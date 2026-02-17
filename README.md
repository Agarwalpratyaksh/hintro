# TaskFlow — Real-Time Task Collaboration Platform

A lightweight **Trello-inspired** real-time task collaboration platform where users can create boards, organize tasks into lists, drag-and-drop across lists, assign members, and see changes live across multiple users.

---

## Table of Contents

- [Demo Credentials](#demo-credentials)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Setup Instructions](#setup-instructions)
- [Frontend Architecture](#frontend-architecture)
- [Backend Architecture](#backend-architecture)
- [Database Schema](#database-schema)
- [API Documentation](#api-documentation)
- [Real-Time Sync Strategy](#real-time-sync-strategy)
- [Scalability Considerations](#scalability-considerations)
- [Assumptions & Trade-offs](#assumptions--trade-offs)

---

## Demo Credentials

| Role  | Email            | Password     |
| ----- | ---------------- | ------------ |
| Admin | admin@test.com   | admin@test   |
| User  | user@test.com    | user@test    |

> Both accounts are pre-seeded. You can also register a new account via the sign-up page.

> Here Admin and User dont have any difference in functionality.

---

## Tech Stack

| Layer     | Technology                                                                 |
| --------- | -------------------------------------------------------------------------- |
| Frontend  | React 19, Vite 7, TypeScript, Tailwind CSS v4, Zustand, @dnd-kit, Axios   |
| Backend   | Node.js, Express 5, TypeScript, Mongoose, Socket.io, JWT, bcryptjs         |
| Database  | MongoDB (via Docker)                                                       |
| Real-Time | Socket.io (WebSocket transport)                                            |

---

## Project Structure

```
assignment/
├── backend/                    # Express API server
│   ├── src/
│   │   ├── config/
│   │   │   └── db.ts           # MongoDB connection
│   │   ├── controllers/
│   │   │   ├── authController.ts
│   │   │   ├── boardController.ts
│   │   │   ├── listController.ts
│   │   │   └── taskController.ts
│   │   ├── middleware/
│   │   │   └── authMiddleware.ts  # JWT verification
│   │   ├── models/
│   │   │   ├── User.ts
│   │   │   ├── Board.ts
│   │   │   ├── List.ts
│   │   │   └── Task.ts
│   │   ├── routes/
│   │   │   ├── authRoutes.ts
│   │   │   ├── boardRoutes.ts
│   │   │   ├── listRoutes.ts
│   │   │   └── taskRoutes.ts
│   │   ├── sockets/
│   │   │   └── socketManager.ts  # Socket.io event handlers
│   │   └── server.ts             # Entry point
│   ├── package.json
│   └── tsconfig.json
│
├── frontend/                   # React SPA
│   ├── src/
│   │   ├── components/
│   │   │   ├── RequireAuth.tsx     # Protected route wrapper
│   │   │   ├── layout/            # Layout components
│   │   │   └── ui/                # Reusable UI components
│   │   ├── pages/
│   │   │   ├── Login.tsx
│   │   │   ├── Register.tsx
│   │   │   ├── Dashboard.tsx      # Board listing
│   │   │   └── BoardView.tsx      # Board with lists, tasks & DnD
│   │   ├── services/
│   │   │   └── api.ts             # Axios instance with interceptors
│   │   ├── store/
│   │   │   ├── useAuthStore.ts    # Auth state (Zustand)
│   │   │   └── useBoardStore.ts   # Board/list/task state + socket
│   │   ├── types/
│   │   │   ├── auth.ts
│   │   │   └── board.ts
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   └── index.css
│   ├── package.json
│   └── vite.config.ts
│
├── PRD.md                      # Product Requirements Document
└── README.md                   # ← You are here
```

---

## Setup Instructions

### Prerequisites

- **Node.js** ≥ 18
- **npm** ≥ 9
- **Docker** (for MongoDB)

### 1. Start MongoDB (Docker)

```bash
docker run -d \
  --name local-mongodb \
  -p 27017:27017 \
  -e MONGO_INITDB_ROOT_USERNAME=admin \
  -e MONGO_INITDB_ROOT_PASSWORD=secretpassword \
  -v mongodb_data:/data/db \
  mongo:latest
```

### 2. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file in the `backend/` directory:

```env
PORT=5000
MONGO_URI=mongodb://admin:secretpassword@localhost:27017/my_app_db?authSource=admin
JWT_SECRET=ece16712749c3816
```

Start the backend dev server:

```bash
npm run dev
```

The API will be available at **http://localhost:5000**.

### 3. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

The frontend will be available at **http://localhost:5173**.

### 4. Seed Demo Users

Register the following accounts via the **Sign Up** page (http://localhost:5173/register):

| Username | Email            | Password     |
| -------- | ---------------- | ------------ |
| admin    | admin@test.com   | admin@test   |
| user     | user@test.com    | user@test    |

Once registered, these credentials can be used to log in at any time.

---

## Frontend Architecture

### Overview

The frontend is a **Single Page Application (SPA)** built with **React 19** and **Vite 7**, using **TypeScript** for type safety.

### Key Architectural Decisions

```
┌──────────────────────────────────────────────────┐
│                    React SPA                      │
│                                                   │
│  ┌─────────────┐   ┌──────────────────────────┐  │
│  │   Pages      │   │   Components             │  │
│  │  Login       │   │  RequireAuth (guard)     │  │
│  │  Register    │   │  Layout components       │  │
│  │  Dashboard   │   │  UI primitives           │  │
│  │  BoardView   │   │                          │  │
│  └──────┬───────┘   └──────────────────────────┘  │
│         │                                         │
│  ┌──────▼──────────────────────────────────────┐  │
│  │         Zustand Stores (State Mgmt)         │  │
│  │  useAuthStore  │  useBoardStore             │  │
│  │  (login/token) │  (boards/lists/tasks/ws)   │  │
│  └──────┬─────────┴──────────┬─────────────────┘  │
│         │                    │                     │
│  ┌──────▼─────┐      ┌──────▼──────┐             │
│  │  Axios API  │      │ Socket.io   │             │
│  │  Service    │      │ Client      │             │
│  └─────────────┘      └─────────────┘             │
└──────────────────────────────────────────────────┘
```

| Concern               | Solution                                                                                                                                              |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Routing**            | `react-router-dom` v7 with a `RequireAuth` wrapper that redirects unauthenticated users to `/login`.                                                  |
| **State Management**   | **Zustand** — lightweight, hook-based stores. `useAuthStore` handles auth tokens; `useBoardStore` manages boards, lists, tasks, and socket lifecycle. |
| **API Communication**  | Centralized **Axios** instance (`services/api.ts`) with a request interceptor that attaches the JWT `Bearer` token from `localStorage`.               |
| **Drag & Drop**        | `@dnd-kit/core` + `@dnd-kit/sortable` for reordering tasks within lists and moving tasks across lists.                                               |
| **Real-Time Updates**  | `socket.io-client` integrated directly into `useBoardStore`. Connects on board entry, listens for `board_updated` / `task_moved` events.             |
| **Styling**            | Tailwind CSS v4 with utility-first approach.                                                                                                          |

### State Flow (Drag & Drop Example)

1. User drags a task card from **List A** to **List B**.
2. `@dnd-kit` fires the `onDragEnd` handler.
3. The store **optimistically updates** the local lists array (instant UI feedback).
4. An API call (`PUT /api/tasks/:id`) persists the new `listId` and `position`.
5. The backend broadcasts a `board_updated` / `task_moved` socket event.
6. A `skipRefetch` flag prevents the originating client from re-fetching (avoids reverting the optimistic update).
7. Other connected clients receive the event and refetch the board.

---

## Backend Architecture

### Overview

The backend is a **RESTful API** built with **Express 5** and **TypeScript**, using **Mongoose** as the ODM and **Socket.io** for real-time communication.

### Architecture Diagram

```
┌──────────────────────────────────────────────────────┐
│                   Express Server                      │
│                                                       │
│  ┌──────────────┐  ┌──────────────────────────────┐  │
│  │  Middleware   │  │         Routes               │  │
│  │  CORS         │  │  /api/auth     (authRoutes)  │  │
│  │  JSON Parser  │  │  /api/boards   (boardRoutes) │  │
│  │  Auth (JWT)   │  │  /api/lists    (listRoutes)  │  │
│  │               │  │  /api/tasks    (taskRoutes)  │  │
│  └──────┬────────┘  └────────┬─────────────────────┘  │
│         │                    │                         │
│  ┌──────▼────────────────────▼─────────────────────┐  │
│  │              Controllers                         │  │
│  │  authController  │  boardController              │  │
│  │  listController  │  taskController               │  │
│  └──────────────────┬──────────────────────────────┘  │
│                     │                                  │
│  ┌──────────────────▼──────────────────────────────┐  │
│  │             Mongoose Models                      │  │
│  │  User  │  Board  │  List  │  Task                │  │
│  └──────────────────┬──────────────────────────────┘  │
│                     │                                  │
│  ┌──────────────────▼────────┐  ┌──────────────────┐  │
│  │        MongoDB            │  │    Socket.io      │  │
│  │  (Docker Container)       │  │  (socketManager)  │  │
│  └───────────────────────────┘  └──────────────────┘  │
└──────────────────────────────────────────────────────┘
```

### Key Design Decisions

| Concern               | Solution                                                                                                            |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------- |
| **Authentication**     | JWT tokens issued on login/register, verified via `authMiddleware`. Supports both `x-auth-token` and `Bearer` headers. |
| **Password Security**  | Passwords hashed with `bcryptjs` (salt rounds = 10) before storage.                                                |
| **Authorization**      | Board access is scoped — users can only access boards they own or are members of.                                   |
| **Cascade Deletes**    | Deleting a board removes all child lists and tasks. Deleting a list removes its tasks.                              |
| **Real-Time Layer**    | Socket.io server runs on the same HTTP server. JWT is validated on socket connection via middleware.                 |
| **Event Broadcasting** | After every task/list mutation, the controller emits events to the relevant board room via `req.app.get('io')`.      |

---

## Database Schema

### Entity-Relationship Diagram

```
┌──────────────────┐       ┌──────────────────┐
│      User        │       │      Board       │
├──────────────────┤       ├──────────────────┤
│ _id: ObjectId    │◄──────│ owner: ObjectId  │
│ username: String │       │ _id: ObjectId    │
│ email: String    │◄──┐   │ title: String    │
│ passwordHash     │   │   │ members: [ObjId] │──► User[]
│ avatarUrl?       │   │   │ createdAt        │
│ createdAt        │   │   │ updatedAt        │
└──────────────────┘   │   └────────┬─────────┘
                       │            │ 1:N
                       │   ┌────────▼─────────┐
                       │   │      List        │
                       │   ├──────────────────┤
                       │   │ _id: ObjectId    │
                       │   │ title: String    │
                       │   │ boardId: ObjectId│──► Board
                       │   │ position: Number │
                       │   │ createdAt        │
                       │   └────────┬─────────┘
                       │            │ 1:N
                       │   ┌────────▼─────────┐
                       │   │      Task        │
                       │   ├──────────────────┤
                       │   │ _id: ObjectId    │
                       │   │ title: String    │
                       │   │ description?     │
                       │   │ listId: ObjectId │──► List
                       │   │ boardId: ObjectId│──► Board (denorm.)
                       └───│ assignees: [ObjId]
                           │ priority: Enum   │  {Low,Medium,High}
                           │ dueDate?: Date   │
                           │ position: Number │
                           │ createdAt        │
                           └──────────────────┘
```

### Indexes & Denormalization

- `User.email` and `User.username` — **unique indexes** for fast lookups and duplicate prevention.
- `Task.boardId` — **denormalized** from `List.boardId` so that all tasks for a board can be fetched in a single query without joining through lists.
- `List.position` and `Task.position` — numeric ordering fields used to maintain consistent sort order.

---

## API Documentation

All protected endpoints require a JWT token as a `Bearer` token in the `Authorization` header.

### Authentication

| Method | Endpoint             | Body                                    | Response                                    | Auth |
| ------ | -------------------- | --------------------------------------- | ------------------------------------------- | ---- |
| POST   | `/api/auth/register` | `{ username, email, password }`         | `{ token }` — JWT token                     | ✗    |
| POST   | `/api/auth/login`    | `{ email, password }`                   | `{ token }` — JWT token                     | ✗    |

### Boards

| Method | Endpoint                    | Body             | Response                                        | Auth |
| ------ | --------------------------- | ---------------- | ----------------------------------------------- | ---- |
| GET    | `/api/boards`               | —                | `Board[]` — owned + member boards               | ✓    |
| POST   | `/api/boards`               | `{ title }`      | `Board` — newly created board                   | ✓    |
| GET    | `/api/boards/:id`           | —                | `Board` — with nested `lists[].cards[]`          | ✓    |
| DELETE | `/api/boards/:id`           | —                | `{ msg }` — cascade deletes lists & tasks        | ✓    |
| POST   | `/api/boards/:id/invite`    | `{ email }`      | `Board` — updated with new member               | ✓    |

### Lists

| Method | Endpoint               | Body                         | Response                | Auth |
| ------ | ---------------------- | ---------------------------- | ----------------------- | ---- |
| GET    | `/api/lists/:boardId`  | —                            | `List[]` — sorted       | ✓    |
| POST   | `/api/lists`           | `{ boardId, title, position }` | `List` — newly created | ✓    |
| PUT    | `/api/lists/:id`       | `{ title?, position? }`     | `List` — updated        | ✓    |
| DELETE | `/api/lists/:id`       | —                            | `{ msg }` — + deletes tasks | ✓ |

### Tasks

| Method | Endpoint             | Body                                                              | Response             | Auth |
| ------ | -------------------- | ----------------------------------------------------------------- | -------------------- | ---- |
| GET    | `/api/tasks`         | Query: `?boardId=...&listId=...`                                  | `Task[]` — filtered  | ✓    |
| POST   | `/api/tasks`         | `{ title, boardId, listId, description?, assignees?, priority?, dueDate?, position? }` | `Task` — created  | ✓    |
| PUT    | `/api/tasks/:id`     | `{ title?, description?, listId?, assignees?, priority?, dueDate?, position? }`        | `Task` — updated  | ✓    |
| DELETE | `/api/tasks/:id`     | —                                                                 | `{ msg }`            | ✓    |

---

## Real-Time Sync Strategy

### Transport

**Socket.io** is used over WebSockets, running on the same HTTP server as the REST API (port 5000).

### Authentication

Socket connections are authenticated via middleware — the client sends the JWT token in `socket.handshake.auth.token`, which is verified before the connection is established.

### Room-Based Architecture

```
User opens Board "Project Alpha"
        │
        ▼
  socket.emit('join_board', boardId)
        │
        ▼
  Server: socket.join(boardId)     ◄── User is now in the board room
        │
        ▼
  Any task/list mutation on this board triggers:
  io.to(boardId).emit('board_updated', { action, payload })
        │
        ▼
  All clients in the room receive the event and refetch board data
```

### Events

| Event            | Direction       | Payload                                    | Description                                |
| ---------------- | --------------- | ------------------------------------------ | ------------------------------------------ |
| `join_board`     | Client → Server | `boardId: string`                          | Join a board room to receive updates       |
| `leave_board`    | Client → Server | `boardId: string`                          | Leave a board room                         |
| `board_updated`  | Server → Client | `{ action, task/taskId }`                  | A list or task was created/updated/deleted  |
| `task_moved`     | Server → Client | `{ taskId, fromListId, toListId, position, task }` | A task was moved between lists      |

### Optimistic Update Strategy

1. **User Action**: Drag-and-drop reorders the local state immediately (zero latency UI).
2. **API Persist**: `PUT /api/tasks/:id` is called to persist the new position/list.
3. **Skip Self-Refetch**: A `skipRefetch` flag (2-second timeout) prevents the originating client from re-fetching on its own emitted socket event, avoiding a UI flicker that would revert the optimistic update.
4. **Peer Sync**: Other clients in the same board room receive the event and refetch fresh data from the server.

---

## Scalability Considerations

### Database

- **Indexing**: Unique indexes on `User.email` and `User.username`. Queries filter on `boardId` and `listId` which benefit from MongoDB's default `_id` index on referenced ObjectIds.
- **Denormalization**: `Task.boardId` is stored directly on tasks (in addition to `Task.listId`) to avoid join-through-lists queries when fetching all tasks for a board.
- **Connection Pooling**: Mongoose manages a connection pool by default.

### Backend

- **Stateless REST**: The API layer is entirely stateless (JWT-based auth). This means the backend can be **horizontally scaled** behind a load balancer with no session affinity required for REST endpoints.
- **Socket.io Scaling**: For multiple Node.js instances, a **Redis Adapter** (`@socket.io/redis-adapter`) would be needed to broadcast events across instances. Currently, single-instance deployment keeps it simple.
- **Separation of Concerns**: Controllers, models, routes, and socket logic are cleanly separated, making it straightforward to extract microservices if needed.

### Frontend

- **Lazy Loading**: React Router supports code-splitting; pages can be lazy-loaded to reduce initial bundle size.
- **Virtualization**: For boards with 1000+ tasks, libraries like `react-window` can virtualize long task lists.
- **State Granularity**: Zustand's selector-based subscriptions prevent unnecessary re-renders — only components consuming changed state slices re-render.

### Deployment

| Component | Recommended Platform     |
| --------- | ------------------------ |
| Frontend  | Vercel / Netlify         |
| Backend   | Render / Railway / Heroku |
| Database  | MongoDB Atlas (free tier) |

---

## Assumptions & Trade-offs

### Assumptions

1. **Small Team Scale**: The platform targets small teams (< 50 members per board). Query patterns and real-time sync are optimized for this scale.
2. **Modern Browser**: The frontend relies on modern JavaScript features and CSS (Tailwind v4). No IE11 support.
3. **Local MongoDB**: Development uses a Docker-based MongoDB instance. For production, MongoDB Atlas is recommended.
4. **Demo Credentials**: Pre-registered users must be created manually via the sign-up page the first time.

### Trade-offs

| Decision                                | Pro                                              | Con                                                           |
| --------------------------------------- | ------------------------------------------------ | ------------------------------------------------------------- |
| **Zustand over Redux**                  | Minimal boilerplate, simple API                  | Less ecosystem tooling (no DevTools time-travel debugging)     |
| **Full board refetch on socket event**  | Simple implementation, always consistent state   | Higher network usage vs. granular patch updates                |
| **Denormalized `boardId` on Task**      | Single query to get all board tasks              | Data duplication; must keep in sync on list moves              |
| **`@dnd-kit` over `react-beautiful-dnd`** | Actively maintained, flexible, modern API       | Slightly more setup code for sortable lists                    |
| **JWT in localStorage**                 | Simple implementation, persists across sessions  | Vulnerable to XSS (httpOnly cookies would be more secure)     |
| **No activity history UI**              | Faster development scope                         | Missing audit log feature (data model supports extension)     |
| **Socket events via REST controllers**  | Single source of truth, no dual write problem    | Tightly couples REST and WebSocket layers                     |
| **Position as integer**                 | Simple ordering                                  | Re-ordering requires updating positions of multiple items     |

---

## Scripts Reference

### Backend

```bash
npm run dev       # Start dev server with nodemon + ts-node
npm run build     # Compile TypeScript to dist/
npm run start     # Run compiled JS (production)
```

### Frontend

```bash
npm run dev       # Start Vite dev server (HMR)
npm run build     # Type-check + production build
npm run preview   # Preview production build locally
npm run lint      # Run ESLint
```

---

## License

This project was built as part of a Full Stack Engineer interview assignment.
