const Report = require('../models/Report');

// @desc    Submit a new report
// @route   POST /api/report
const submitReport = async (req, res) => {
    try {
        const { deviceId } = req.user;
        const { barcode, productName, issueType, description } = req.body || {};

        // 1. Basic Validation
        const isText = (value) => value === undefined || typeof value === 'string';
        if (![barcode, productName, issueType, description].every(isText)) {
            return res.status(400).json({ message: "Invalid report." });
        }
        if (!barcode || !issueType || barcode.length > 32) {
            return res.status(400).json({ message: "Barcode and Issue Type are required." });
        }

        // 🧹 SANITIZATION: Clean extra spaces
        const cleanDesc = description ? description.trim() : '';
        const cleanName = productName ? productName.trim().slice(0, 200) : 'Unknown Product';

        // 🔒 LOCK 1: Spam Protection (Limit Description Length)
        if (cleanDesc.length > 300) {
            return res.status(400).json({ message: "Description is too long. Please keep it under 300 characters." });
        }

        // 🔒 LOCK 2: Duplicate Protection (Flood Control)
        // Check agar 'Same Device' ne 'Same Product' par 'Same Issue' report kiya hai aur wo abhi Pending hai
        const existingReport = await Report.findOne({ 
            barcode: barcode, 
            issueType: issueType,
            status: 'Pending',
            deviceId
        });

        if (existingReport) {
            return res.status(400).json({ message: "You have already reported this issue. We are reviewing it." });
        }

        // Create Report
        await Report.create({
            deviceId,
            barcode,
            productName: cleanName,
            issueType,
            description: cleanDesc
        });

        res.status(201).json({ 
            success: true, 
            message: "Report submitted successfully."
        });

    } catch (error) {
        console.error("Report Error:", error.message);
        res.status(500).json({ message: "Server Error" });
    }
};

module.exports = { submitReport };