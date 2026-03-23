# ShopApp — Практические занятия 7–11

Полнофункциональное веб-приложение с аутентификацией, JWT-токенами, RBAC и React-фронтендом.

## Структура проекта

```
project/
├── backend/          # Node.js + Express сервер
│   ├── index.js      # Главный файл сервера
│   └── package.json
└── frontend/         # React + Vite приложение
    ├── src/
    │   ├── api/
    │   │   └── index.js          # Axios клиент с interceptors
    │   ├── context/
    │   │   └── AuthContext.jsx   # Глобальный auth-контекст
    │   ├── components/
    │   │   ├── Layout.jsx        # Шапка + навигация
    │   │   └── UI.jsx            # Переиспользуемые компоненты
    │   ├── pages/
    │   │   ├── LoginPage.jsx
    │   │   ├── RegisterPage.jsx
    │   │   ├── ProductsPage.jsx
    │   │   ├── ProductDetailPage.jsx
    │   │   ├── UsersPage.jsx
    │   │   └── ProfilePage.jsx
    │   ├── App.jsx               # Роутинг
    │   ├── main.jsx
    │   └── index.css             # Глобальные стили
    ├── index.html
    ├── vite.config.js
    └── package.json
```

## Запуск

### Бэкенд
```bash
cd backend
npm install
npm start         # или: npm run dev (с nodemon)
# Сервер: http://localhost:3000
```

### Фронтенд
```bash
cd frontend
npm install
npm run dev
# Приложение: http://localhost:5173
```

## API маршруты

### Auth (Гость)
| Метод | Маршрут | Описание |
|-------|---------|----------|
| POST | /api/auth/register | Регистрация |
| POST | /api/auth/login | Вход |
| POST | /api/auth/refresh | Обновление токенов |

### Auth (Пользователь+)
| Метод | Маршрут | Описание |
|-------|---------|----------|
| GET | /api/auth/me | Текущий пользователь |

### Users (Администратор)
| Метод | Маршрут | Описание |
|-------|---------|----------|
| GET | /api/users | Список пользователей |
| GET | /api/users/:id | Пользователь по id |
| PUT | /api/users/:id | Обновить пользователя |
| DELETE | /api/users/:id | Заблокировать |

### Products
| Метод | Маршрут | Доступ | Описание |
|-------|---------|--------|----------|
| GET | /api/products | user+ | Список товаров |
| GET | /api/products/:id | user+ | Товар по id |
| POST | /api/products | seller/admin | Создать товар |
| PUT | /api/products/:id | seller/admin | Обновить товар |
| DELETE | /api/products/:id | admin | Удалить товар |

## Роли (RBAC)

| Роль | Товары | Пользователи |
|------|--------|--------------|
| **user** | Просмотр | — |
| **seller** | Просмотр + создание + редактирование | — |
| **admin** | Полный доступ | Полный доступ |


