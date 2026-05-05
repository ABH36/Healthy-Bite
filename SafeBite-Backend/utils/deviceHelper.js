const extractDeviceId = (req) => {
    // Check all possible locations for deviceId
    let id = req.headers['x-device-id'] || req.query.deviceId || req.body?.deviceId || req.params?.deviceId;
    
    // Handle stringified null/undefined
    if (id === 'undefined' || id === 'null' || id === '') {
        id = null;
    }
    
    // Clean the string
    if (id) {
        id = id.trim();
    }
    
    return id;
};

module.exports = { extractDeviceId };
