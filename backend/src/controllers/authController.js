const jwt = require("jsonwebtoken");
const Cart = require("../models/Cart");
const Order = require("../models/Order");
const User = require("../models/User");

const TOKEN_DURATION = "7d";
const EMAIL_PATTERN = /^\S+@\S+\.\S+$/;

const signToken = (user) =>
  jwt.sign({ id: user._id.toString() }, process.env.JWT_SECRET, {
    expiresIn: TOKEN_DURATION,
  });

// Données de l'utilisateur renvoyées au client (jamais le mot de passe)
const publicUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
});

// Rattache au compte le panier et les commandes du visiteur (identifié par x-session-id)
const linkSession = async (req, user) => {
  const sessionId = (req.header("x-session-id") || "").trim();
  if (!sessionId) return;

  try {
    await Order.updateMany({ sessionId, user: null }, { user: user._id });
    await Cart.updateOne({ sessionId, user: null }, { user: user._id });
  } catch (error) {
    console.error(`Auth : rattachement de la session impossible (${error.message})`);
  }
};

// POST /api/auth/register : { name, email, password }
const register = async (req, res) => {
  try {
    const { name, email, password } = req.body || {};
    const cleanName = String(name || "").trim();
    const cleanEmail = String(email || "").trim().toLowerCase();
    const cleanPassword = String(password || "");

    if (!cleanName) {
      return res.status(400).json({ message: "Le nom est obligatoire" });
    }
    if (!EMAIL_PATTERN.test(cleanEmail)) {
      return res.status(400).json({ message: "Adresse email invalide" });
    }
    if (cleanPassword.length < 8) {
      return res
        .status(400)
        .json({ message: "Le mot de passe doit contenir au moins 8 caractères" });
    }
    if (cleanPassword.length > 72) {
      return res
        .status(400)
        .json({ message: "Le mot de passe ne doit pas dépasser 72 caractères" });
    }

    const existing = await User.findOne({ email: cleanEmail });
    if (existing) {
      return res.status(409).json({ message: "Un compte existe déjà avec cette adresse email" });
    }

    // Le mot de passe est chiffré (bcrypt) par le modèle avant l'enregistrement
    const user = await User.create({
      name: cleanName,
      email: cleanEmail,
      password: cleanPassword,
    });

    await linkSession(req, user);

    res.status(201).json({ token: signToken(user), user: publicUser(user) });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "Un compte existe déjà avec cette adresse email" });
    }
    res.status(500).json({ message: "Erreur serveur", error: error.message });
  }
};

// POST /api/auth/login : { email, password }
const login = async (req, res) => {
  try {
    const { email, password } = req.body || {};
    const cleanEmail = String(email || "").trim().toLowerCase();
    const cleanPassword = String(password || "");

    if (!cleanEmail || !cleanPassword) {
      return res.status(400).json({ message: "Email et mot de passe obligatoires" });
    }

    // Le mot de passe est exclu par défaut : on le demande explicitement pour le comparer
    const user = await User.findOne({ email: cleanEmail }).select("+password");
    const valid = user ? await user.comparePassword(cleanPassword) : false;

    // Même message dans les deux cas : on ne révèle pas si l'email existe
    if (!valid) {
      return res.status(401).json({ message: "Email ou mot de passe incorrect" });
    }

    await linkSession(req, user);

    res.json({ token: signToken(user), user: publicUser(user) });
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur", error: error.message });
  }
};

// GET /api/auth/me : utilisateur correspondant au jeton
const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.userId);

    if (!user) {
      return res.status(401).json({ message: "Utilisateur introuvable" });
    }

    res.json({ user: publicUser(user) });
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur", error: error.message });
  }
};

module.exports = { register, login, getMe };