import React, { useCallback, useEffect, useState } from 'react';
import Landing from './Landing.jsx';
import Machines from './Machines.jsx';
import Training from './Training.jsx';
import Report from './Report.jsx';
import HandTest from './HandTest.jsx';

function useRoute() {
  const [path, setPath] = useState(window.location.pathname);
  useEffect(() => {
    const onPop = () => setPath(window.location.pathname);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  const navigate = useCallback((to) => {
    if (to === window.location.pathname) return;
    window.history.pushState({}, '', to);
    setPath(to);
    window.scrollTo(0, 0);
  }, []);
  return [path, navigate];
}

export default function App() {
  const [path, navigate] = useRoute();

  if (path === '/' || path === '') return <Landing navigate={navigate} />;
  if (path === '/machines') return <Machines navigate={navigate} />;
  if (path === '/train' || path.startsWith('/train/')) return <Training navigate={navigate} />;
  if (path.startsWith('/r/')) return <Report id={decodeURIComponent(path.slice(3))} navigate={navigate} />;
  if (path === '/instructor') return <Instructor navigate={navigate} />;
  if (path === '/dev/hand-test') return <HandTest />;
  return <Landing navigate={navigate} />;
}
