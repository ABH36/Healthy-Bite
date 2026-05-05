const Report = require('../models/Report');
const { extractDeviceId } = require('../utils/deviceHelper');

// @desc    Submit a new report
// @route   POST /api/report
const submitReport = async (req, res) => {
    try {
        const deviceId = extractDeviceId(req);
        const { barcode, productName, issueType, description } = req.body;

        // 1. Basic Validation
        if (!barcode || !issueType) {
            return res.status(400).json({ message: "Barcode and Issue Type are required." });
        }

        // 🧹 SANITIZATION: Clean extra spaces
        const cleanDesc = description ? description.trim() : '';
        const cleanName = productName ? productName.trim() : 'Unknown Product';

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
            // ✅ Optional: Agar deviceId hai to usse bhi check karo (Strict Mode)
            ...(deviceId && { deviceId: deviceId }) 
        });

        if (existingReport) {
            return res.status(400).json({ message: "You have already reported this issue. We are reviewing it." });
        }

        // Create Report
        const report = await Report.create({
            deviceId: deviceId || 'Anonymous', // ✅ Track who reported
            barcode,
            productName: cleanName,
            issueType,
            description: cleanDesc
        });

        res.status(201).json({ 
            success: true, 
            message: "Report submitted successfully.",
            data: report 
        });

    } catch (error) {
        console.error("Report Error:", error.message);
        res.status(500).json({ message: "Server Error" });
    }
};

module.exports = { submitReport };