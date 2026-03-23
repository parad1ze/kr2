const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const cors = require("cors");
const swaggerJsdoc = require("swagger-jsdoc");
const swaggerUi = require("swagger-ui-express");

const app = express();
app.use(express.json());
app.use(cors());




const PORT = 3000;

// ─── Swagger ──────────────────────────────────────────────────────────────────
const swaggerOptions = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "ShopApp API",
      version: "1.0.0",
      description: "REST API для управления товарами с JWT-аутентификацией и RBAC",
    },
    servers: [{ url: `http://localhost:${PORT}`, description: "Локальный сервер" }],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
        },
      },
      schemas: {
        User: {
          type: "object",
          properties: {
            id: { type: "string", example: "1" },
            email: { type: "string", example: "user@example.com" },
            first_name: { type: "string", example: "Иван" },
            last_name: { type: "string", example: "Иванов" },
            role: { type: "string", enum: ["user", "seller", "admin"], example: "user" },
            isBlocked: { type: "boolean", example: false },
          },
        },
        Product: {
          type: "object",
          properties: {
            id: { type: "string", example: "1" },
            title: { type: "string", example: "iPhone 15" },
            category: { type: "string", example: "Электроника" },
            description: { type: "string", example: "Смартфон Apple" },
            price: { type: "number", example: 89990 },
            createdBy: { type: "string", example: "2" },
            imageUrl: { type: "string", nullable: true, example: "http://localhost:3000/uploads/product_1_123.jpg" },
          },
        },
        TokenPair: {
          type: "object",
          properties: {
            accessToken: { type: "string" },
            refreshToken: { type: "string" },
          },
        },
        Error: {
          type: "object",
          properties: {
            error: { type: "string", example: "Описание ошибки" },
          },
        },
      },
    },
  },
  apis: ["./index.js"],
};

const swaggerSpec = swaggerJsdoc(swaggerOptions);

// Swagger UI на /api-docs
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// ─── Секреты и время жизни токенов ───────────────────────────────────────────
const ACCESS_SECRET = "access_secret_key_change_in_prod";
const REFRESH_SECRET = "refresh_secret_key_change_in_prod";
const ACCESS_EXPIRES_IN = "15m";
const REFRESH_EXPIRES_IN = "7d";

// ─── In-memory хранилища ──────────────────────────────────────────────────────
// Пользователь: { id, email, first_name, last_name, passwordHash, role, isBlocked }
const users = [];
// Товар: { id, title, category, description, price }
const products = [];
// Хранилище refresh-токенов
const refreshTokens = new Set();

// ─── Вспомогательные функции ──────────────────────────────────────────────────
function generateAccessToken(user) {
  return jwt.sign(
    { sub: user.id, email: user.email, role: user.role },
    ACCESS_SECRET,
    { expiresIn: ACCESS_EXPIRES_IN }
  );
}

function generateRefreshToken(user) {
  return jwt.sign(
    { sub: user.id, email: user.email, role: user.role },
    REFRESH_SECRET,
    { expiresIn: REFRESH_EXPIRES_IN }
  );
}

// ─── Middleware ───────────────────────────────────────────────────────────────
function authMiddleware(req, res, next) {
  const header = req.headers.authorization || "";
  const [scheme, token] = header.split(" ");

  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ error: "Missing or invalid Authorization header" });
  }

  try {
    const payload = jwt.verify(token, ACCESS_SECRET);
    req.user = payload;
    next();
  } catch (err) {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
}

function roleMiddleware(allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: "Forbidden" });
    }
    next();
  };
}

// ─── AUTH ROUTES ──────────────────────────────────────────────────────────────

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     summary: Регистрация пользователя
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, first_name, last_name, password]
 *             properties:
 *               email:    { type: string, example: user@example.com }
 *               first_name: { type: string, example: Иван }
 *               last_name:  { type: string, example: Иванов }
 *               password: { type: string, example: qwerty123 }
 *               role:     { type: string, enum: [user, seller, admin], example: user }
 *     responses:
 *       201:
 *         description: Пользователь создан
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/User' }
 *       400: { description: Не переданы обязательные поля }
 *       409: { description: Email уже занят }
 */
app.post("/api/auth/register", async (req, res) => {
  const { email, first_name, last_name, password, role } = req.body;

  if (!email || !password || !first_name || !last_name) {
    return res.status(400).json({ error: "email, first_name, last_name and password are required" });
  }

  const exists = users.some((u) => u.email === email);
  if (exists) {
    return res.status(409).json({ error: "Email already exists" });
  }

  // Допускаем роли: user, seller, admin (в реальном приложении admin не должен создаваться так)
  const allowedRoles = ["user", "seller", "admin"];
  const assignedRole = allowedRoles.includes(role) ? role : "user";

  const passwordHash = await bcrypt.hash(password, 10);
  const user = {
    id: String(users.length + 1),
    email,
    first_name,
    last_name,
    passwordHash,
    role: assignedRole,
    isBlocked: false,
  };

  users.push(user);

  res.status(201).json({
    id: user.id,
    email: user.email,
    first_name: user.first_name,
    last_name: user.last_name,
    role: user.role,
  });
});

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Вход в систему
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email:    { type: string, example: user@example.com }
 *               password: { type: string, example: qwerty123 }
 *     responses:
 *       200:
 *         description: Успешный вход, возвращает пару токенов
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/TokenPair' }
 *       400: { description: Не переданы обязательные поля }
 *       401: { description: Неверные учётные данные }
 *       403: { description: Пользователь заблокирован }
 */
app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: "email and password are required" });
  }

  const user = users.find((u) => u.email === email);
  if (!user) {
    return res.status(401).json({ error: "Invalid credentials" });
  }

  if (user.isBlocked) {
    return res.status(403).json({ error: "User is blocked" });
  }

  const isValid = await bcrypt.compare(password, user.passwordHash);
  if (!isValid) {
    return res.status(401).json({ error: "Invalid credentials" });
  }

  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);
  refreshTokens.add(refreshToken);

  res.json({ accessToken, refreshToken });
});

/**
 * @swagger
 * /api/auth/refresh:
 *   post:
 *     summary: Обновление пары токенов
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [refreshToken]
 *             properties:
 *               refreshToken: { type: string }
 *     responses:
 *       200:
 *         description: Новая пара токенов
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/TokenPair' }
 *       400: { description: refreshToken не передан }
 *       401: { description: Невалидный или истёкший refresh-токен }
 */
app.post("/api/auth/refresh", (req, res) => {
  const { refreshToken } = req.body;

  if (!refreshToken) {
    return res.status(400).json({ error: "refreshToken is required" });
  }

  if (!refreshTokens.has(refreshToken)) {
    return res.status(401).json({ error: "Invalid refresh token" });
  }

  try {
    const payload = jwt.verify(refreshToken, REFRESH_SECRET);
    const user = users.find((u) => u.id === payload.sub);

    if (!user) {
      return res.status(401).json({ error: "User not found" });
    }

    if (user.isBlocked) {
      return res.status(403).json({ error: "User is blocked" });
    }

    // Ротация refresh-токена
    refreshTokens.delete(refreshToken);
    const newAccessToken = generateAccessToken(user);
    const newRefreshToken = generateRefreshToken(user);
    refreshTokens.add(newRefreshToken);

    res.json({ accessToken: newAccessToken, refreshToken: newRefreshToken });
  } catch (err) {
    return res.status(401).json({ error: "Invalid or expired refresh token" });
  }
});

/**
 * @swagger
 * /api/auth/me:
 *   get:
 *     summary: Текущий пользователь
 *     tags: [Auth]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: Данные текущего пользователя
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/User' }
 *       401: { description: Токен не передан или недействителен }
 */
app.get(
  "/api/auth/me",
  authMiddleware,
  (req, res) => {
    const user = users.find((u) => u.id === req.user.sub);
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }
    res.json({
      id: user.id,
      email: user.email,
      first_name: user.first_name,
      last_name: user.last_name,
      role: user.role,
    });
  }
);

// ─── USERS ROUTES (только Администратор) ─────────────────────────────────────

/**
 * @swagger
 * /api/users:
 *   get:
 *     summary: Список всех пользователей
 *     tags: [Users]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: Массив пользователей
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items: { $ref: '#/components/schemas/User' }
 *       401: { description: Не аутентифицирован }
 *       403: { description: Недостаточно прав (нужна роль admin) }
 */
app.get(
  "/api/users",
  authMiddleware,
  roleMiddleware(["admin"]),
  (req, res) => {
    const safeUsers = users.map(({ passwordHash, ...u }) => u);
    res.json(safeUsers);
  }
);

/**
 * @swagger
 * /api/users/{id}:
 *   get:
 *     summary: Пользователь по ID
 *     tags: [Users]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/User' }
 *       404: { description: Пользователь не найден }
 */
app.get(
  "/api/users/:id",
  authMiddleware,
  roleMiddleware(["admin"]),
  (req, res) => {
    const user = users.find((u) => u.id === req.params.id);
    if (!user) return res.status(404).json({ error: "User not found" });
    const { passwordHash, ...safeUser } = user;
    res.json(safeUser);
  }
);

/**
 * @swagger
 * /api/users/{id}:
 *   put:
 *     summary: Обновить пользователя
 *     tags: [Users]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               email:      { type: string }
 *               first_name: { type: string }
 *               last_name:  { type: string }
 *               role:       { type: string, enum: [user, seller, admin] }
 *               password:   { type: string }
 *     responses:
 *       200:
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/User' }
 *       404: { description: Пользователь не найден }
 */
app.put(
  "/api/users/:id",
  authMiddleware,
  roleMiddleware(["admin"]),
  async (req, res) => {
    const user = users.find((u) => u.id === req.params.id);
    if (!user) return res.status(404).json({ error: "User not found" });

    const { email, first_name, last_name, role, password } = req.body;
    if (email) user.email = email;
    if (first_name) user.first_name = first_name;
    if (last_name) user.last_name = last_name;
    if (role && ["user", "seller", "admin"].includes(role)) user.role = role;
    if (password) user.passwordHash = await bcrypt.hash(password, 10);

    const { passwordHash, ...safeUser } = user;
    res.json(safeUser);
  }
);

/**
 * @swagger
 * /api/users/{id}:
 *   delete:
 *     summary: Заблокировать пользователя
 *     tags: [Users]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Пользователь заблокирован }
 *       404: { description: Пользователь не найден }
 */
app.delete(
  "/api/users/:id",
  authMiddleware,
  roleMiddleware(["admin"]),
  (req, res) => {
    const user = users.find((u) => u.id === req.params.id);
    if (!user) return res.status(404).json({ error: "User not found" });

    user.isBlocked = true;
    res.json({ message: "User blocked", id: user.id });
  }
);

// ─── PRODUCTS ROUTES ──────────────────────────────────────────────────────────

/**
 * @swagger
 * /api/products:
 *   post:
 *     summary: Создать товар
 *     tags: [Products]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title, category, description, price]
 *             properties:
 *               title:       { type: string, example: iPhone 15 }
 *               category:    { type: string, example: Электроника }
 *               description: { type: string, example: Смартфон Apple }
 *               price:       { type: number, example: 89990 }
 *               imageUrl:    { type: string, nullable: true, example: "https://picsum.photos/seed/phone/400/300" }
 *     responses:
 *       201:
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Product' }
 *       400: { description: Не переданы обязательные поля }
 *       403: { description: Нужна роль seller или admin }
 */
app.post(
  "/api/products",
  authMiddleware,
  roleMiddleware(["seller", "admin"]),
  (req, res) => {
    const { title, category, description, price, imageUrl } = req.body;
    if (!title || !category || !description || price === undefined) {
      return res.status(400).json({ error: "title, category, description and price are required" });
    }

    const product = {
      id: String(products.length + 1),
      title,
      category,
      description,
      price: Number(price),
      imageUrl: imageUrl || null,
      createdBy: req.user.sub,
    };

    products.push(product);
    res.status(201).json(product);
  }
);

/**
 * @swagger
 * /api/products:
 *   get:
 *     summary: Список товаров
 *     tags: [Products]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200:
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items: { $ref: '#/components/schemas/Product' }
 *       403: { description: Нужна роль user, seller или admin }
 */
app.get(
  "/api/products",
  authMiddleware,
  roleMiddleware(["user", "seller", "admin"]),
  (req, res) => {
    res.json(products);
  }
);

/**
 * @swagger
 * /api/products/{id}:
 *   get:
 *     summary: Товар по ID
 *     tags: [Products]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Product' }
 *       404: { description: Товар не найден }
 */
app.get(
  "/api/products/:id",
  authMiddleware,
  roleMiddleware(["user", "seller", "admin"]),
  (req, res) => {
    const product = products.find((p) => p.id === req.params.id);
    if (!product) return res.status(404).json({ error: "Product not found" });
    res.json(product);
  }
);

/**
 * @swagger
 * /api/products/{id}:
 *   put:
 *     summary: Обновить товар
 *     tags: [Products]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               title:       { type: string }
 *               category:    { type: string }
 *               description: { type: string }
 *               price:       { type: number }
 *               imageUrl:    { type: string, nullable: true, example: "https://picsum.photos/seed/phone/400/300" }
 *     responses:
 *       200:
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Product' }
 *       403: { description: Нужна роль seller или admin }
 *       404: { description: Товар не найден }
 */
app.put(
  "/api/products/:id",
  authMiddleware,
  roleMiddleware(["seller", "admin"]),
  (req, res) => {
    const product = products.find((p) => p.id === req.params.id);
    if (!product) return res.status(404).json({ error: "Product not found" });

    const { title, category, description, price, imageUrl } = req.body;
    if (title) product.title = title;
    if (category) product.category = category;
    if (description) product.description = description;
    if (price !== undefined) product.price = Number(price);
    if (imageUrl !== undefined) product.imageUrl = imageUrl || null;

    res.json(product);
  }
);

/**
 * @swagger
 * /api/products/{id}:
 *   delete:
 *     summary: Удалить товар
 *     tags: [Products]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Товар удалён }
 *       403: { description: Нужна роль admin }
 *       404: { description: Товар не найден }
 */
app.delete(
  "/api/products/:id",
  authMiddleware,
  roleMiddleware(["admin"]),
  (req, res) => {
    const index = products.findIndex((p) => p.id === req.params.id);
    if (index === -1) return res.status(404).json({ error: "Product not found" });

    products.splice(index, 1);
    res.json({ message: "Product deleted" });
  }
);



// ─── IMAGE URL ────────────────────────────────────────────────────────────────

/**
 * @swagger
 * /api/products/{id}/image:
 *   patch:
 *     summary: Установить фото товара по URL
 *     tags: [Products]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [imageUrl]
 *             properties:
 *               imageUrl:
 *                 type: string
 *                 example: https://example.com/photo.jpg
 *     responses:
 *       200:
 *         description: URL фото сохранён, возвращает обновлённый товар
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Product' }
 *       400: { description: imageUrl не передан }
 *       403: { description: Нужна роль seller или admin }
 *       404: { description: Товар не найден }
 */
app.patch(
  "/api/products/:id/image",
  authMiddleware,
  roleMiddleware(["seller", "admin"]),
  (req, res) => {
    const product = products.find((p) => p.id === req.params.id);
    if (!product) return res.status(404).json({ error: "Product not found" });

    const { imageUrl } = req.body;
    if (!imageUrl) return res.status(400).json({ error: "imageUrl is required" });

    product.imageUrl = imageUrl;
    res.json(product);
  }
);

/**
 * @swagger
 * /api/products/{id}/image:
 *   delete:
 *     summary: Удалить фото товара
 *     tags: [Products]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Фото удалено }
 *       403: { description: Нужна роль seller или admin }
 *       404: { description: Товар не найден }
 */
app.delete(
  "/api/products/:id/image",
  authMiddleware,
  roleMiddleware(["seller", "admin"]),
  (req, res) => {
    const product = products.find((p) => p.id === req.params.id);
    if (!product) return res.status(404).json({ error: "Product not found" });

    product.imageUrl = null;
    res.json({ message: "Фото удалено", product });
  }
);

// ─── Start ────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`Сервер запущен на http://localhost:${PORT}`);
  console.log(`Swagger UI:  http://localhost:${PORT}/api-docs`);
});
