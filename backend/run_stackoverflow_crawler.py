from crawler.stackoverflow_api import (
    stack_overflow_crawler
)


result = stack_overflow_crawler.fetch_python_questions(
    max_questions=500,
    min_score=3,
    require_accepted=True,
    output_path="stackoverflow_python_questions.json",
)

print()
print("Crawl summary")
print("-------------")
print(f"Questions: {result['count']}")
print(
    "Accepted-answer fetch failures: "
    f"{result['accepted_answer_fetch_failures']}"
)
print(
    "Quota remaining: "
    f"{result['quota_remaining']}"
)
