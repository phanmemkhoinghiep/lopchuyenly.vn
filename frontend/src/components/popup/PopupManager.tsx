import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import AnniversaryPopup from './AnniversaryPopup';

export default function PopupManager() {
  const [showAnniversary, setShowAnniversary] = useState(false);
  const [key, setKey] = useState(0);
  const location = useLocation();

  useEffect(() => {
    if (location.pathname === '/') {
      setKey((k) => k + 1);
      setShowAnniversary(true);
    } else {
      setShowAnniversary(false);
    }
  }, [location.pathname]);

  return (
    <>
      {showAnniversary && <AnniversaryPopup key={key} onClose={() => setShowAnniversary(false)} />}
    </>
  );
}