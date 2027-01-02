---
id: c301-01
title: 지저분한 글자 정리하기
objective: 변수와 문자열 기능을 써서 사람이 제각각 입력한 글자를 같은 모양으로 정리한다
minutes: 20
status: review
version: 1
review_due: 2028-01-02
sources:
  - title: "Python 자습서: 파이썬의 간략한 소개"
    url: https://docs.python.org/ko/3/tutorial/introduction.html
  - title: "Python 문서: 문자열 메서드"
    url: https://docs.python.org/ko/3/library/stdtypes.html#string-methods
---

## 먼저 해 보기

세 사람이 설문의 "관심 분야" 칸에 이렇게 적었습니다.

```text
"ChatGPT"
"  chatgpt"
"Chat GPT "
```

사람은 모두 같은 말이라는 것을 압니다. 컴퓨터는 몇 가지로 볼까요? 예상한 숫자를 적어 두고 읽어 보세요.

## 실행할 준비

아래 코드는 Python이 있는 곳이면 어디서나 실행됩니다. 둘 중 편한 쪽을 고르세요.

- **설치 없이:** [Google Colab](https://colab.research.google.com/)에서 새 노트북을 엽니다. Google 계정이 필요합니다.
- **내 PC에서:** [python.org](https://www.python.org/downloads/)에서 Python을 설치하고 함께 설치되는 IDLE을 엽니다.

**복사하지 말고 직접 입력해 보세요.** 오타를 내고 고치는 것도 연습입니다.

## 값에 이름 붙이기

Python에서 글자는 따옴표로 감쌉니다. 이런 글자 값을 **문자열**이라고 합니다. 등호(`=`)를 쓰면 값에 이름을 붙일 수 있고, 이 이름을 **변수**라고 합니다.

```python
answer = "  chatgpt"
print(answer)
print(len(answer))
```

```output
  chatgpt
9
```

`print`는 값을 화면에 보여 주고, `len`은 글자 수를 셉니다. `chatgpt`는 일곱 글자인데 9가 나왔습니다. 앞의 공백 두 칸도 글자로 세기 때문입니다.

## 컴퓨터는 한 글자만 달라도 다르다고 봅니다

등호 두 개(`==`)는 두 값이 같은지 묻습니다. 같으면 `True`, 다르면 `False`입니다.

```python
print("ChatGPT" == "chatgpt")
print("chatgpt" == "  chatgpt")
```

```output
False
False
```

대문자와 소문자가 달라도, 공백이 있어도 다른 값입니다. 그러니 첫 질문의 답은 **세 가지**입니다. 이대로 세면 "ChatGPT에 관심 있는 사람 3명"이 "서로 다른 답 3개"가 됩니다.

## 같은 모양으로 바꾸기

문자열 뒤에 점을 찍고 기능 이름을 쓰면 바꾼 결과를 얻습니다.

| 기능 | 하는 일 |
|---|---|
| `.strip()` | 앞뒤 공백을 없앤다 |
| `.lower()` | 영어를 소문자로 바꾼다 |
| `.replace("A", "B")` | A를 모두 찾아 B로 바꾼다 |

```python
answer = "  ChatGPT "
cleaned = answer.strip().lower()
print(cleaned)
print(cleaned == "chatgpt")
```

```output
chatgpt
True
```

`answer.strip().lower()`는 왼쪽부터 차례로 읽습니다. 공백을 없애고, 그 결과를 소문자로 바꿉니다.

## 자주 하는 실수

문자열의 기능은 **원래 값을 바꾸지 않고 새 값을 돌려줍니다.** 결과에 이름을 붙이지 않으면 사라집니다.

```python
answer = "  ChatGPT "
answer.strip()
print(len(answer))

answer = answer.strip()
print(len(answer))
```

```output
10
7
```

정리했는데도 그대로라면 결과를 변수에 담았는지 먼저 확인하세요.
