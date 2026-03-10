# Todo API Server

프론트엔드 API 연습용 로컬 Todo 서버입니다. Fastify, SQLite, Zod를 사용하며 실제 백엔드처럼 지연 시간, 검증 오류, 랜덤 서버 오류, 필터링, 정렬, 페이지네이션을 제공합니다.

## 설치

```bash
pnpm install
```

## 실행

```bash
pnpm dev
```

서버 기본 주소:

- `http://localhost:3001`
- Swagger UI: `http://localhost:3001/docs`

## 동작 특징

- SQLite 파일 기반 영속성
- 전역 200ms ~ 800ms 응답 지연
- `/health`를 제외한 요청에 대해 약 10% 확률의 랜덤 500 에러
- Zod 기반 요청 검증
- 키워드 검색, 완료 여부 필터, 정렬, 페이지네이션 지원

## API 목록

- `GET /health`
- `GET /todos`
- `GET /todos/:id`
- `POST /todos`
- `PATCH /todos/:id`
- `PATCH /todos/:id/done`
- `DELETE /todos/:id`

## 예시 요청

전체 목록 조회:

```bash
curl 'http://localhost:3001/todos?page=1&limit=10&sort=latest'
```

검색 + 필터:

```bash
curl 'http://localhost:3001/todos?keyword=react&isDone=false&sort=dueDateAsc'
```

단건 조회:

```bash
curl 'http://localhost:3001/todos/1'
```

생성:

```bash
curl -X POST 'http://localhost:3001/todos' \
  -H 'Content-Type: application/json' \
  -d '{
    "title": "TanStack Query 적용",
    "desc": "목록 조회와 mutation 연결",
    "dueDate": "2026-03-20"
  }'
```

부분 수정:

```bash
curl -X PATCH 'http://localhost:3001/todos/1' \
  -H 'Content-Type: application/json' \
  -d '{
    "isDone": true,
    "desc": "완료 처리까지 연결"
  }'
```

완료 상태만 수정:

```bash
curl -X PATCH 'http://localhost:3001/todos/1/done' \
  -H 'Content-Type: application/json' \
  -d '{
    "isDone": true
  }'
```

삭제:

```bash
curl -X DELETE 'http://localhost:3001/todos/1'
```

## 응답 형식

성공 단건:

```json
{
  "data": {
    "id": 1,
    "title": "React 공부",
    "desc": "",
    "isDone": false,
    "dueDate": "2026-03-15",
    "createdAt": "2026-03-11T00:00:00.000Z",
    "updatedAt": "2026-03-11T00:00:00.000Z"
  }
}
```

성공 목록:

```json
{
  "data": [],
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 4,
    "hasNext": false
  }
}
```

에러:

```json
{
  "message": "Validation failed",
  "errors": {
    "title": [
      "제목은 필수입니다."
    ]
  }
}
```
