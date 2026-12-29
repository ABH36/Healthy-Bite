// They ask every app to say who is calling
const headers = () => ({ 'User-Agent': `HealthyBite/2.0${process.env.OFF_CONTACT ? ` (${process.env.OFF_CONTACT})` : ''}` });

module.exports = { headers };
