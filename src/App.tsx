import { Routes, Route } from 'react-router-dom';
import Layout from './components/layout/Layout';
import Home from './pages/Home';
import ThuMoi from './pages/ThuMoi';
import SuKien from './pages/SuKien';
import KyYeu from './pages/KyYeu';
import KyUc from './pages/KyUc';
import HeQuyChieu from './pages/HeQuyChieu';
import LienHe from './pages/LienHe';
import TinTuc from './pages/TinTuc';
import NotFound from './pages/NotFound';
import PopupManager from './components/popup/PopupManager';

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/thu-moi" element={<ThuMoi />} />
        <Route path="/chuong-trinh" element={<SuKien />} />
        <Route path="/su-kien" element={<SuKien />} />
        <Route path="/ky-yeu" element={<KyYeu />} />
        <Route path="/ky-uc" element={<KyUc />} />
        <Route path="/he-quy-chieu" element={<HeQuyChieu />} />
        <Route path="/lien-he" element={<LienHe />} />
        <Route path="/tin-tuc" element={<TinTuc />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      <PopupManager />
    </Layout>
  );
}