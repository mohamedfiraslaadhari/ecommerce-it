const jwt = require("jsonwebtoken");

// Lit le jeton dans l'en-tête "Authorization: Bearer <jeton>" et vérifie sa signature
const readToken = (req) => {
  const header = req.header("authorization") || "";
  const [scheme, token] = header.split(" ");

  if (scheme !== "Bearer" || !token) {
    return null;
  }

  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return null;
  }
};

// Identifie l'utilisateur si le jeton est valide, sans jamais bloquer la requête
const optionalAuth = (req, res, next) => {
  const payload = readToken(req);
  req.userId = payload ? payload.id : null;
  next();
};

// Refuse la requête (401) si le jeton est absent ou invalide
const requireAuth = (req, res, next) => {
  const payload = readToken(req);

  if (!payload) {
    return res.status(401).json({ message: "Authentification requise" });
  }

  req.userId = payload.id;
  next();
};

module.exports = { optionalAuth, requireAuth };