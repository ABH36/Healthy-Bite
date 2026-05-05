const fs = require("fs");
const path = require("path");

const Product = require("../models/productModel");
const User = require("../models/userModel")
const Report = require("../models/Report");
const Alert = require("../models/Alert");
const HealthCard = require("../models/HealthCard");

exports.triggerBackup = async (req, res) => {
  try {
    const stamp = new Date().toISOString().replace(/:/g, "-");
    const dir = path.join(__dirname, "../backups");
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

    const backup = {
      meta: { createdAt: new Date() },
      data: {
        products: await Product.find(),
        users: await User.find(),
        reports: await Report.find(),
        alerts: await Alert.find(),
        cards: await HealthCard.find()
      }
    };

    const backupData = JSON.stringify(backup, null, 2);
    const sizeInMB = Buffer.byteLength(backupData) / (1024 * 1024);

    if (sizeInMB > 50) {
      return res.status(413).json({ message: "Backup too large (>50MB). Please prune data." });
    }

    const file = `safebite_backup_${stamp}.json`;
    await fs.promises.writeFile(path.join(dir, file), backupData);

    res.json({ success: true, file, size: `${sizeInMB.toFixed(2)} MB` });
  } catch (e) {
    console.error("Backup Failed:", e);
    res.status(500).json({ message: "Backup Failed", error: e.message });
  }
};

exports.getBackups = (req, res) => {
  const dir = path.join(__dirname, "../backups");
  if (!fs.existsSync(dir)) return res.json({ data: [] });
  res.json({ data: fs.readdirSync(dir).reverse() });
};
