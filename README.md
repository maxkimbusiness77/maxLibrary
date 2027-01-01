# Maximize Your World — Digital Library V4

HTML / CSS / Vanilla JS. 별도 빌드 없음.

## 실행 및 배포
`python -m http.server 8000` 실행 후 http://localhost:8000 접속.
GitHub Pages: Settings → Pages → Deploy from a branch → main / (root).
기존 V3에서 교체할 경우 assets/books의 기존 예시 SVG는 삭제하세요. 실제 표지 파일은 보존하세요.

## 콘텐츠 관리
`data/contents.json` 수정. group: tech 또는 growth. categories: book, course, free 중 복수 지정 가능. All에는 한 번만 표시됩니다.
coverStyle: classic, minimal, modern. coverColor, textColor로 색상 지정. image가 비어 있으면 CSS 표지, 실제 표지는 assets/books/my-book.webp 등의 상대 경로 입력 (2:3 권장).

links 배열에는 개수 제한 없이 추가 가능. type: book, course, free, other. 유효한 HTTP(S) URL만 표시되며 새 탭으로 열립니다. 예시 도서와 빈 URL은 실제 판매 정보가 아닙니다.

```json
{"categories":["book","course"],"links":[{"name":"인프런","type":"course","url":"https://example.com/course"},{"name":"네이버","type":"book","url":"https://example.com/book"}]}
```
각 행은 독립 스크롤(휠, 드래그, 터치, 화살표)을 지원합니다. 책 클릭 시 동일 화면 팝업, Escape로 닫기.
