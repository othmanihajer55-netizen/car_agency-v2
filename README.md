# Roadify · Car Rental Platform

A booking application for a car rental agency. Customers browse the fleet, check availability for their dates, book cars and cancel reservations. Admins manage the fleet, reservations and users from a dashboard.

## Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, React Router |
| Backend | Node.js 20, Express 4, JWT, bcrypt |
| Database | MongoDB 7 with Mongoose |
| Tests | `node:test` (unit tests, plus integration tests against a real MongoDB) |
| CI/CD | GitHub Actions |
| Containers | Docker, Docker Compose, nginx |

## Architecture

```
Browser ──► http://localhost:3000
              │
              ▼
        frontend (nginx)  ── serves the React build, proxies /api
              │  /api/*
              ▼
        backend (Express) ── REST API, JWT auth, business rules
              │
              ▼
        mongo (MongoDB 7) ── data volume "mongo-data"

Networks:  web-net (frontend ↔ backend)   db-net (backend ↔ mongo)
```

Only the frontend port is published to the host. The API and the database are reachable only inside the Docker networks.

## Run with Docker

```bash
cp .env.example .env                              # then change the secrets
docker compose up -d --build                      # build images and start the stack
docker compose run --rm backend node src/seed.js  # create the admin account and sample cars
```

Open http://localhost:3000. Sign in with the `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `.env` to reach the dashboard at `/admin`.

Useful commands:

```bash
docker compose ps                  # container status and health
docker compose logs -f backend     # follow the API logs
docker images | grep roadify       # built images
docker network ls | grep roadify   # the two networks
docker compose down                # stop (keeps the database)
docker compose down -v             # stop and delete the database volume
```

## Run locally without Docker

Requires Node.js 20+ and a running MongoDB.

```bash
cd backend
cp .env.example .env        # MONGO_URL points at your local MongoDB
npm install
npm run seed
npm run dev                 # API on http://localhost:5000

cd ../frontend
npm install
npm run dev                 # app on http://localhost:5173 (proxies /api to the API)
```

## Tests

```bash
cd backend
npm test                                                             # unit tests
TEST_MONGO_URL=mongodb://127.0.0.1:27017/roadify_test npm test       # unit + integration
cd ../frontend && npm run build                                      # production build
```

Integration tests drop the database named in `TEST_MONGO_URL`, so always point them at a separate test database.

## API

| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | public | Create an account |
| POST | `/api/auth/login` | public | Get a JWT |
| GET | `/api/auth/me` | user | Current user |
| GET | `/api/cars` | public | List cars. Filters: `category`, `search`, `maxPrice`, `sort`, `startDate`, `endDate` |
| GET | `/api/cars/:id` | public | Car details |
| POST | `/api/cars` | admin | Add a car |
| PUT | `/api/cars/:id` | admin | Update a car |
| DELETE | `/api/cars/:id` | admin | Delete a car (refused if it has upcoming bookings) |
| POST | `/api/reservations` | user | Book a car |
| GET | `/api/reservations/mine` | user | My reservations |
| PATCH | `/api/reservations/:id/cancel` | owner or admin | Cancel a reservation |
| GET | `/api/reservations` | admin | All reservations (`?status=`) |
| PATCH | `/api/reservations/:id/status` | admin | Change a reservation's status |
| GET | `/api/admin/stats` | admin | Dashboard counters and revenue |
| GET | `/api/admin/users` | admin | List users |
| PATCH | `/api/admin/users/:id/role` | admin | Change a user's role |
| GET | `/api/health` | public | Health check (503 while the database is unreachable) |

## CI/CD (GitHub Actions)

`.github/workflows/ci.yml` runs on every push and pull request to `main`:

1. **Backend tests**: starts a MongoDB 7 service, then runs the unit and integration tests.
2. **Frontend build**: installs dependencies and builds the production bundle.
3. **Docker images and Compose smoke test** (after 1 and 2 succeed): builds both images, starts the whole stack with `docker compose up`, waits until `/api/health` answers through nginx, then tears it down.

## Git workflow

- `main` holds the working version. Each feature lives on its own branch (`feature/backend-api`, `feature/frontend-ui`, `feature/ci-github-actions`, `feature/docker`).
- Each branch is merged into `main` through a pull request, reviewed by the other team member, and merged with a merge commit.

## Project structure

```
├── backend/                 Express API
│   ├── src/
│   │   ├── models/          Mongoose schemas (User, Car, Reservation)
│   │   ├── routes/          auth, cars, reservations, admin
│   │   ├── middleware/      JWT auth, role checks, error handling
│   │   ├── utils/           booking rules (dates, pricing, overlaps)
│   │   ├── seed.js          admin account and sample cars
│   │   └── server.js        entry point
│   ├── tests/               unit and integration tests
│   └── Dockerfile
├── frontend/                React app
│   ├── src/
│   │   ├── pages/           Home, Cars, CarDetail, Reservations, Auth, Admin
│   │   ├── components/      Navbar, Footer, CarCard, SearchBar, ...
│   │   └── context/         authentication state
│   ├── nginx.conf           serves the build and proxies /api
│   └── Dockerfile           multi-stage: Node build, then nginx
├── .github/workflows/ci.yml GitHub Actions pipeline
├── docker-compose.yml       the whole stack
└── .env.example             configuration template
```

## Known limitations

- **Concurrent bookings:** two customers booking the same car at the same moment can both pass the availability check. A transaction or a unique slot index would close this gap.
- **No payments:** reservations are confirmed immediately.
- **Placeholder car images:** cars are drawn as SVG illustrations tinted with a colour. Adding an image field to the car model would allow real photos.
- **Static marketing content:** the statistics, testimonial and rewards banner are copied from the design.
- **Secrets:** the admin password is passed to the container as an environment variable. Use a secrets manager in production.
- **MongoDB password:** `MONGO_ROOT_PASSWORD` is embedded in the connection string, so use letters and digits only (or URL-encode special characters).

## Car photos

Each car can show a photo. Put the image files in `frontend/public/cars/` with these names:

| Car | File |
|---|---|
| Tesla Model 3 | `tesla-model-3.jpg` |
| BMW X5 | `bmw-x5.jpg` |
| Ford Mustang | `ford-mustang.jpg` |
| Mercedes C-Class | `mercedes-c-class.jpg` |
| Toyota Corolla Hybrid | `toyota-corolla-hybrid.jpg` |
| Mercedes Sprinter | `mercedes-sprinter.jpg` |

The home page hero photo is `frontend/public/hero-car.jpg`.

Any car can use a different photo: open the Admin dashboard, choose **Edit car**, and set the **Photo** field to a path such as `/cars/bmw-x5.jpg` or a full image URL. If a photo is missing, the site shows a drawn placeholder instead.

If you use photos from Wikimedia Commons, use only freely licensed images and credit the photographer as the licence requires.
