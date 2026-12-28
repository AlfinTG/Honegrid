import React, { useCallback, useEffect, useState } from 'react';
import Landing from './Landing.jsx';
import Machines from './Machines.jsx';
import Training from './Training.jsx';
import Report from './Report.jsx';
import HandTest from './HandTest.jsx';
import Instructor from './Instructor.jsx';

function pathnameOf(to) {
  try { return new URL(to, window.location.origin).pathname; } catch { return to.split('?')[0].split('#')[0]; }
}

function useRoute() {
  const [path, setPath] = useState(window.location.pathname);
  useEffect(() => {
    const onPop = () => setPath(window.location.pathname);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  const navigate = useCallback((to) => {
    const targetPath = pathnameOf(to);
    const currentFull = window.location.pathname + window.location.search;
    if (to === currentFull) return;
    window.history.pushState({}, '', to);
    setPath(targetPath);
    window.scrollTo(0, 0);
  }, []);
  return [path, navigate];
}

export default function App() {
  const [path, navigate] = useRoute();

  if (path === '/' || path === '') return <Landing navigate={navigate} />;
  if (path === '/machines') return <Machines navigate={navigate} />;
  if (path === '/train') return <Training navigate={navigate} />;
  if (path.startsWith('/train/')) return <Training navigate={navigate} />;
  if (path.startsWith('/r/')) return <Report id={decodeURIComponent(path.slice(3))} navigate={navigate} />;
  if (path === '/instructor') return <Instructor navigate={navigate} />;
  if (path === '/dev/hand-test') return <HandTest />;
  return <Landing navigate={navigate} />;
}