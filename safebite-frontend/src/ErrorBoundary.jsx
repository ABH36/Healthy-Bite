import React from 'react';

class ErrorBoundary extends React.Component {
    state = { failed: false };

    static getDerivedStateFromError() {
        return { failed: true };
    }

    componentDidCatch(error) {
        console.error('Screen crashed:', error);
    }

    render() {
        if (!this.state.failed) return this.props.children;
        return (
            <div role="alert" className="min-h-screen bg-[#0A0A0A] flex flex-col items-center justify-center p-6 text-center">
                <h1 className="text-xl font-black text-white mb-2">Something went wrong / कुछ गड़बड़ हो गई</h1>
                <p className="text-sm text-gray-400 mb-6">Please reload the app. / कृपया ऐप फिर से खोलें।</p>
                <button onClick={() => window.location.assign('/')} className="bg-[#1DBF73] text-black font-bold px-6 py-3 rounded-xl">
                    Reload / फिर से खोलें
                </button>
            </div>
        );
    }
}

export default ErrorBoundary;
