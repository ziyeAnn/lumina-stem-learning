class TeacherAgent:
    def generate_recommendation(
        self,
        misconception_stats: list,
        total_students: int
    ):
        """
        根据班级 misconception 统计生成教学建议。
        """

        # 没有学生
        if total_students == 0:
            return {
                "priority": "low",
                "summary": "No student data available.",
                "recommendation": (
                    "Collect more learner interaction data "
                    "before adjusting instruction."
                ),
                "target_concept": None,
                "affected_students": 0,
                "affected_ratio": 0.0
            }

        # 没有 misconception
        if not misconception_stats:
            return {
                "priority": "low",
                "summary": (
                    "No recurring misconception was detected."
                ),
                "recommendation": (
                    "Continue the current teaching plan and "
                    "monitor future student performance."
                ),
                "target_concept": None,
                "affected_students": 0,
                "affected_ratio": 0.0
            }

        # 找出影响学生人数最多的问题
        top_item = max(
            misconception_stats,
            key=lambda item: item["affected_students"]
        )

        misconception = top_item["misconception"]
        affected_students = top_item["affected_students"]

        ratio = affected_students / total_students

        # 判断优先级
        if ratio >= 0.6:
            priority = "high"

        elif ratio >= 0.3:
            priority = "medium"

        else:
            priority = "low"

        # 针对不同 misconception 给出建议
        recommendation_map = {
            "return_statement": (
                "Review the difference between print() and return. "
                "Consider adding a short worked example before "
                "the next coding activity."
            ),

            "function_definition": (
                "Review Python function structure, including "
                "function names, parameters, indentation, "
                "and function bodies."
            ),

            "python_syntax": (
                "Provide a short syntax review focusing on "
                "colons, parentheses, indentation, and "
                "common Python syntax errors."
            ),

            "general_python": (
                "Provide additional guided practice and review "
                "the relevant Python concepts before progressing."
            )
        }

        recommendation = recommendation_map.get(
            misconception,
            (
                "Review this concept with the class and provide "
                "additional scaffolding activities."
            )
        )

        return {
            "priority": priority,

            "summary": (
                f"{affected_students} of {total_students} students "
                f"show difficulty with '{misconception}'."
            ),

            "recommendation": recommendation,

            "target_concept": misconception,

            "affected_students": affected_students,

            "affected_ratio": round(ratio, 3)
        }