import secrets
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from database.db import get_db
from database import models, auth_models
from database.classroom_models import Classroom, Membership, ClassroomCourse
from api.auth import require_session

router = APIRouter(tags=['Classrooms'])


class ClassroomCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    description: str = Field(default='', max_length=500)


class ClassroomUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=100)
    description: str | None = Field(default=None, max_length=500)


class Invite(BaseModel):
    invite_code: str = Field(min_length=1, max_length=100)


class CourseLink(BaseModel):
    course_id: int


def role(session, expected):
    if session.role != expected:
        raise HTTPException(403, 'Access denied')


def own(db, session, classroom_id):
    role(session, 'teacher')
    classroom = db.query(Classroom).filter(
        Classroom.id == classroom_id,
        Classroom.teacher_id == session.teacher_id,
        Classroom.deleted_at.is_(None),
    ).first()
    if not classroom:
        raise HTTPException(404, 'Classroom not found')
    return classroom


def student_ids(db, teacher_id, classroom_id=None):
    query = db.query(Membership.student_id).join(
        Classroom, Classroom.id == Membership.classroom_id
    ).filter(
        Classroom.teacher_id == teacher_id,
        Classroom.deleted_at.is_(None),
        Membership.status == 'active',
    )
    if classroom_id is not None:
        query = query.filter(Classroom.id == classroom_id)
    return [row[0] for row in query.distinct().all()]


def allowed_courses(db, student_id):
    return [row[0] for row in db.query(ClassroomCourse.course_id).join(
        Membership, Membership.classroom_id == ClassroomCourse.classroom_id
    ).join(
        Classroom, Classroom.id == Membership.classroom_id
    ).filter(
        Membership.student_id == student_id,
        Membership.status == 'active',
        Classroom.archived_at.is_(None),
        Classroom.deleted_at.is_(None),
    ).distinct().all()]


def payload(db, classroom, teacher=False):
    teacher_account = db.get(auth_models.TeacherAccount, classroom.teacher_id)
    linked_courses = db.query(models.Course).join(
        ClassroomCourse, ClassroomCourse.course_id == models.Course.id
    ).filter(ClassroomCourse.classroom_id == classroom.id).all()
    result = {
        'id': classroom.id,
        'name': classroom.name,
        'description': classroom.description or '',
        'teacher': teacher_account.name if teacher_account else '',
        'courses': [{'id': course.id, 'title': course.title} for course in linked_courses],
        'member_count': db.query(Membership).filter_by(
            classroom_id=classroom.id, status='active'
        ).count(),
        'is_archived': classroom.archived_at is not None,
        'created_at': classroom.created_at.isoformat() if classroom.created_at else None,
    }
    if teacher:
        result['invite_code'] = classroom.invite_code
    return result


def clean_name(name):
    if name is None or not name.strip():
        raise HTTPException(422, 'Classroom name is required')
    return name.strip()


@router.get('/teacher/classrooms')
def teacher_list(session=Depends(require_session), db: Session = Depends(get_db)):
    role(session, 'teacher')
    classrooms = db.query(Classroom).filter(
        Classroom.teacher_id == session.teacher_id,
        Classroom.deleted_at.is_(None),
    ).order_by(Classroom.created_at.desc()).all()
    return [payload(db, classroom, True) for classroom in classrooms]


@router.post('/teacher/classrooms')
def create_classroom(data: ClassroomCreate, session=Depends(require_session), db: Session = Depends(get_db)):
    role(session, 'teacher')
    classroom = Classroom(
        name=clean_name(data.name),
        description=(data.description or '').strip(),
        teacher_id=session.teacher_id,
        invite_code=secrets.token_hex(8).upper(),
    )
    db.add(classroom)
    db.commit()
    db.refresh(classroom)
    return payload(db, classroom, True)


@router.patch('/teacher/classrooms/{classroom_id}')
def update_classroom(classroom_id: int, data: ClassroomUpdate, session=Depends(require_session), db: Session = Depends(get_db)):
    classroom = own(db, session, classroom_id)
    updates = data.model_dump(exclude_unset=True)
    if 'name' in updates:
        classroom.name = clean_name(updates['name'])
    if 'description' in updates:
        classroom.description = (updates['description'] or '').strip()
    db.commit()
    db.refresh(classroom)
    return payload(db, classroom, True)


@router.post('/teacher/classrooms/{classroom_id}/archive')
def archive_classroom(classroom_id: int, session=Depends(require_session), db: Session = Depends(get_db)):
    classroom = own(db, session, classroom_id)
    if classroom.archived_at is None:
        classroom.archived_at = datetime.utcnow()
        db.commit()
    return payload(db, classroom, True)


@router.post('/teacher/classrooms/{classroom_id}/restore')
def restore_classroom(classroom_id: int, session=Depends(require_session), db: Session = Depends(get_db)):
    classroom = own(db, session, classroom_id)
    classroom.archived_at = None
    db.commit()
    return payload(db, classroom, True)


@router.delete('/teacher/classrooms/{classroom_id}')
def delete_classroom(classroom_id: int, session=Depends(require_session), db: Session = Depends(get_db)):
    classroom = own(db, session, classroom_id)
    # Soft-delete: retain memberships, course links and learning history for audit/research.
    classroom.deleted_at = datetime.utcnow()
    classroom.invite_code = f'DELETED-{classroom.id}-{secrets.token_hex(4).upper()}'
    db.commit()
    return {'ok': True, 'deleted': True, 'history_retained': True}


@router.post('/teacher/classrooms/{classroom_id}/reset-invite')
def reset_invite(classroom_id: int, session=Depends(require_session), db: Session = Depends(get_db)):
    classroom = own(db, session, classroom_id)
    if classroom.archived_at is not None:
        raise HTTPException(409, 'Restore the classroom before resetting its invitation code')
    classroom.invite_code = secrets.token_hex(8).upper()
    db.commit()
    db.refresh(classroom)
    return payload(db, classroom, True)


@router.get('/teacher/classrooms/{classroom_id}/members')
def classroom_members(classroom_id: int, session=Depends(require_session), db: Session = Depends(get_db)):
    own(db, session, classroom_id)
    ids = student_ids(db, session.teacher_id, classroom_id)
    students = db.query(models.Student).filter(models.Student.id.in_(ids)).order_by(models.Student.id.asc()).all() if ids else []
    return [{'id': student.id, 'name': student.name, 'email': student.email} for student in students]


@router.delete('/teacher/classrooms/{classroom_id}/members/{student_id}')
def remove_member(classroom_id: int, student_id: int, session=Depends(require_session), db: Session = Depends(get_db)):
    classroom = own(db, session, classroom_id)
    if classroom.archived_at is not None:
        raise HTTPException(409, 'Restore the classroom before changing its members')
    leave_member(db, classroom_id, student_id)
    return {'ok': True}


@router.post('/teacher/classrooms/{classroom_id}/courses')
def link_course(classroom_id: int, data: CourseLink, session=Depends(require_session), db: Session = Depends(get_db)):
    classroom = own(db, session, classroom_id)
    if classroom.archived_at is not None:
        raise HTTPException(409, 'Restore the classroom before linking courses')
    course = db.get(models.Course, data.course_id)
    if not course or course.teacher_id != session.teacher_id:
        raise HTTPException(403, 'Only your own courses can be linked')
    if not db.get(ClassroomCourse, (classroom_id, data.course_id)):
        db.add(ClassroomCourse(classroom_id=classroom_id, course_id=data.course_id))
        db.commit()
    db.refresh(classroom)
    return payload(db, classroom, True)


@router.delete('/teacher/classrooms/{classroom_id}/courses/{course_id}')
def unlink_course(classroom_id: int, course_id: int, session=Depends(require_session), db: Session = Depends(get_db)):
    classroom = own(db, session, classroom_id)
    row = db.get(ClassroomCourse, (classroom_id, course_id))
    if row:
        db.delete(row)
        db.commit()
    db.refresh(classroom)
    return payload(db, classroom, True)


@router.get('/student/classrooms')
def student_list(session=Depends(require_session), db: Session = Depends(get_db)):
    role(session, 'student')
    classrooms = db.query(Classroom).join(
        Membership, Membership.classroom_id == Classroom.id
    ).filter(
        Membership.student_id == session.student_id,
        Membership.status == 'active',
        Classroom.archived_at.is_(None),
        Classroom.deleted_at.is_(None),
    ).order_by(Classroom.created_at.desc()).all()
    return [payload(db, classroom) for classroom in classrooms]


@router.post('/student/classrooms/join')
def join_classroom(data: Invite, session=Depends(require_session), db: Session = Depends(get_db)):
    role(session, 'student')
    classroom = db.query(Classroom).filter(
        Classroom.invite_code == data.invite_code.strip().upper(),
        Classroom.archived_at.is_(None),
        Classroom.deleted_at.is_(None),
    ).first()
    if not classroom:
        raise HTTPException(404, 'Invalid or unavailable classroom invitation')
    membership = db.get(Membership, (classroom.id, session.student_id))
    if membership and membership.status == 'active':
        return payload(db, classroom)
    if not membership:
        membership = Membership(classroom_id=classroom.id, student_id=session.student_id)
        db.add(membership)
    membership.status = 'active'
    membership.joined_at = datetime.utcnow()
    membership.left_at = None
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, 'Please retry')
    db.refresh(classroom)
    return payload(db, classroom)


def leave_member(db, classroom_id, student_id):
    membership = db.get(Membership, (classroom_id, student_id))
    if not membership or membership.status != 'active':
        raise HTTPException(404, 'Membership not found')
    membership.status = 'left'
    membership.left_at = datetime.utcnow()
    db.commit()


@router.post('/student/classrooms/{classroom_id}/leave')
def leave_classroom(classroom_id: int, session=Depends(require_session), db: Session = Depends(get_db)):
    role(session, 'student')
    classroom = db.query(Classroom).filter(
        Classroom.id == classroom_id, Classroom.deleted_at.is_(None), Classroom.archived_at.is_(None)
    ).first()
    if not classroom:
        raise HTTPException(404, 'Classroom not found')
    leave_member(db, classroom_id, session.student_id)
    return {'ok': True}
