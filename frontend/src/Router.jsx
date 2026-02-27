import React from 'react';
import App from './App';
import AdminDashboard from './AdminDashboard';

function Router() {
  // Simple hash-based routing
  const [route, setRoute] = React.useState(window.location.hash.slice(1) || '/');

  React.useEffect(() => {
    const handleHashChange = () => {
      setRoute(window.location.hash.slice(1) || '/');
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  if (route === '/admin') {
    return <AdminDashboard />;
  }

  return <App />;
}

export default Router;
