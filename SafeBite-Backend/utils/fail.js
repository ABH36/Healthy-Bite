// The one way to answer an unexpected error: the reason goes to the log, never to the user
const fail = (res, action, err) => {
    console.error(`${action} failed:`, err.message);
    res.status(500).json({ message: 'Server Error' });
};

module.exports = { fail };
