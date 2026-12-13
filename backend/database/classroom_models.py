from datetime import datetime
from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Text
from database.db import Base


class Classroom(Base):
    __tablename__ = 'classrooms'

    id = Column(Integer, primary_key=True)
    teacher_id = Column(Integer, ForeignKey('teacher_accounts.id'), nullable=False, index=True)
    name = Column(String, nullable=False)
    description = Column(Text, nullable=False, default='')
    invite_code = Column(String, unique=True, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    archived_at = Column(DateTime, nullable=True)
    deleted_at = Column(DateTime, nullable=True)


class Membership(Base):
    __tablename__ = 'classroom_memberships'

    classroom_id = Column(Integer, ForeignKey('classrooms.id'), primary_key=True)
    student_id = Column(Integer, ForeignKey('students.id'), primary_key=True)
    status = Column(String, default='active', nullable=False)
    joined_at = Column(DateTime, default=datetime.utcnow)
    left_at = Column(DateTime, nullable=True)


class ClassroomCourse(Base):
    __tablename__ = 'classroom_courses'

    classroom_id = Column(Integer, ForeignKey('classrooms.id'), primary_key=True)
    course_id = Column(Integer, ForeignKey('courses.id'), primary_key=True)
