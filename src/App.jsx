import React, { useState, useEffect, useRef } from 'react';
import { Camera, Plus, History, ArrowLeft, Image as ImageIcon, Dumbbell, Calendar, ChevronRight, Cloud, Loader2, Trash2 } from 'lucide-react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, signInWithCustomToken, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, collection, onSnapshot, doc, setDoc, deleteDoc } from 'firebase/firestore';

// --- 雲端資料庫初始化 (由系統環境自動提供設定) ---
const firebaseConfig = typeof __firebase_config !== 'undefined' ? JSON.parse(__firebase_config) : {};
const app = Object.keys(firebaseConfig).length > 0 ? initializeApp(firebaseConfig) : null;
const auth = app ? getAuth(app) : null;
const db = app ? getFirestore(app) : null;
const appId = typeof __app_id !== 'undefined' ? __app_id : 'gym-tracker-v1';

// --- 工具函數：壓縮圖片 ---
const compressImage = (file) => {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target.result;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 600;
        const scaleSize = MAX_WIDTH / img.width;
        canvas.width = MAX_WIDTH;
        canvas.height = img.height * scaleSize;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.6));
      };
    };
  });
};

export default function App() {
  const [currentView, setCurrentView] = useState('home');
  const [activeTab, setActiveTab] = useState('上肢');
  const [machines, setMachines] = useState([]);
  const [records, setRecords] = useState([]);
  const [selectedMachine, setSelectedMachine] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // --- 身份驗證 ---
  useEffect(() => {
    if (!auth) { setLoading(false); return; }
    const initAuth = async () => {
      if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
        await signInWithCustomToken(auth, __initial_auth_token);
      } else {
        await signInAnonymously(auth);
      }
    };
    initAuth();
    return onAuthStateChanged(auth, (u) => { setUser(u); if (u) setLoading(false); });
  }, []);

  // --- 即時同步雲端資料 ---
  useEffect(() => {
    if (!user || !db) return;
    const mRef = collection(db, 'artifacts', appId, 'users', user.uid, 'machines');
    const unsubM = onSnapshot(mRef, (s) => setMachines(s.docs.map(d => ({id: d.id, ...d.data()}))));
    const rRef = collection(db, 'artifacts', appId, 'users', user.uid, 'records');
    const unsubR = onSnapshot(rRef, (s) => setRecords(s.docs.map(d => ({id: d.id, ...d.data()}))));
    return () => { unsubM(); unsubR(); };
  }, [user]);

  if (loading) return (
    <div className="flex flex-col h-screen bg-gray-50 items-center justify-center">
      <Loader2 className="animate-spin text-blue-600 mb-2" size={40} />
      <p className="text-gray-500 font-bold">同步雲端資料中...</p>
    </div>
  );

  const BottomNav = () => (
    <div className="absolute bottom-0 left-0 right-0 bg-white border-t border-gray-200 flex justify-around p-2 pb-6 z-30 shadow-lg">
      <button onClick={() => setCurrentView('home')} className={`flex flex-col items-center p-2 ${currentView === 'home' ? 'text-blue-600' : 'text-gray-400'}`}>
        <Dumbbell size={24} /><span className="text-xs mt-1 font-bold">器材</span>
      </button>
      <button onClick={() => setCurrentView('history')} className={`flex flex-col items-center p-2 ${currentView === 'history' ? 'text-blue-600' : 'text-gray-400'}`}>
        <Calendar size={24} /><span className="text-xs mt-1 font-bold">日誌</span>
      </button>
    </div>
  );

  const HomeView = () => (
    <div className="flex flex-col h-screen bg-gray-50 max-w-md mx-auto relative overflow-hidden">
      <header className="bg-blue-600 text-white p-4 flex justify-between items-center shadow-md">
        <h1 className="text-xl font-bold">我的健身紀錄</h1>
        <div className="text-[10px] bg-blue-700 px-2 py-1 rounded-full flex items-center gap-1"><Cloud size={10}/> 雲端同步中</div>
      </header>
      <div className="flex bg-white shadow-sm">
        <button className={`flex-1 py-3 font-bold ${activeTab === '上肢' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-400'}`} onClick={() => setActiveTab('上肢')}>上肢</button>
        <button className={`flex-1 py-3 font-bold ${activeTab === '下肢' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-400'}`} onClick={() => setActiveTab('下肢')}>下肢</button>
      </div>
      <div className="flex-1 overflow-y-auto p-4 pb-32 space-y-3">
        {machines.filter(m => m.category === activeTab).map(machine => {
          const lastR = records.filter(r => r.machineId === machine.id).sort((a,b) => new Date(b.date)-new Date(a.date))[0];
          return (
            <div key={machine.id} onClick={() => {setSelectedMachine(machine); setCurrentView('detail')}} className="bg-white p-3 rounded-xl shadow-sm flex items-center gap-3 active:scale-95 transition-transform">
              <div className="h-14 w-14 bg-gray-100 rounded-lg overflow-hidden flex-shrink-0">
                {machine.photo ? <img src={machine.photo} className="w-full h-full object-cover"/> : <ImageIcon className="m-auto text-gray-300 h-full"/>}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-bold text-gray-800 truncate">{machine.name}</div>
                <div className="text-xs text-gray-400">{lastR ? `上次：${lastR.weight} 單位` : '尚無紀錄'}</div>
              </div>
              <ChevronRight className="text-gray-300"/>
            </div>
          );
        })}
      </div>
      <button onClick={() => setCurrentView('add')} className="absolute bottom-24 right-6 bg-blue-600 text-white p-4 rounded-full shadow-xl z-20"><Plus size={24}/></button>
      <BottomNav />
    </div>
  );

  const HistoryView = () => {
    const dates = [...new Set(records.map(r => r.date))].sort((a,b) => new Date(b)-new Date(a));
    return (
      <div className="flex flex-col h-screen bg-gray-50 max-w-md mx-auto">
        <header className="bg-blue-600 text-white p-4 font-bold text-center shadow-md">訓練日誌</header>
        <div className="flex-1 overflow-y-auto p-4 pb-32 space-y-4">
          {dates.map(date => (
            <div key={date} className="bg-white rounded-xl shadow-sm overflow-hidden border border-gray-100">
              <div className="bg-gray-50 p-2 px-3 border-b text-sm font-bold text-gray-600 flex justify-between">
                <span>{date}</span>
              </div>
              <div className="p-2 space-y-2">
                {records.filter(r => r.date === date).map(r => {
                  const m = machines.find(mac => mac.id === r.machineId);
                  return (
                    <div key={r.id} className="flex justify-between items-center text-sm border-b border-gray-50 pb-2 last:border-0 last:pb-0">
                      <span className="font-medium text-gray-700">{m?.name || '已刪除器材'}</span>
                      <span className="bg-blue-50 text-blue-600 px-2 py-1 rounded font-bold">{r.weight}u | {r.sets}x{r.reps}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
        <BottomNav />
      </div>
    );
  };

  const AddView = () => {
    const [name, setName] = useState('');
    const [cat, setCat] = useState(activeTab);
    const [photo, setPhoto] = useState(null);
    const fileRef = useRef();

    const save = async () => {
      if(!name) return alert('請輸入名稱');
      const id = Date.now().toString();
      await setDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'machines', id), {id, name, category: cat, photo});
      setCurrentView('home');
    };

    return (
      <div className="flex flex-col h-screen bg-white max-w-md mx-auto">
        <header className="p-4 flex items-center gap-4 border-b">
          <button onClick={() => setCurrentView('home')}><ArrowLeft/></button>
          <span className="font-bold flex-1">新增器材</span>
          <button onClick={save} className="text-blue-600 font-bold">儲存</button>
        </header>
        <div className="p-6 space-y-6">
          <div onClick={() => fileRef.current.click()} className="h-40 border-2 border-dashed rounded-xl bg-gray-50 flex items-center justify-center overflow-hidden">
            {photo ? <img src={photo} className="w-full h-full object-cover"/> : <Camera className="text-gray-300"/>}
          </div>
          <input type="file" accept="image/*" capture="environment" ref={fileRef} className="hidden" onChange={async (e) => setPhoto(await compressImage(e.target.files[0]))}/>
          <input placeholder="器材名稱" value={name} onChange={e => setName(e.target.value)} className="w-full p-3 bg-gray-50 rounded-lg outline-none border focus:border-blue-500"/>
          <div className="flex gap-2">
            {['上肢', '下肢'].map(c => <button key={c} onClick={() => setCat(c)} className={`flex-1 p-3 rounded-lg font-bold border ${cat === c ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-400'}`}>{c}</button>)}
          </div>
        </div>
      </div>
    );
  };

  const DetailView = () => {
    const [w, setW] = useState('');
    const [s, setS] = useState('4');
    const [r, setR] = useState('10');
    const mRecords = records.filter(r => r.machineId === selectedMachine.id).sort((a,b) => new Date(b.date)-new Date(a.date));

    const saveRecord = async () => {
      if(!w) return alert('請輸入重量');
      const id = Date.now().toString();
      await setDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'records', id), {
        id, machineId: selectedMachine.id, date: new Date().toISOString().split('T')[0],
        weight: parseFloat(w), sets: parseInt(s), reps: parseInt(r)
      });
      alert('紀錄成功！');
    };

    const delMachine = async () => {
      if(window.confirm('確定刪除器材？')){
        await deleteDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'machines', selectedMachine.id));
        setCurrentView('home');
      }
    };

    return (
      <div className="flex flex-col h-screen bg-gray-50 max-w-md mx-auto">
        <header className="p-4 bg-white flex items-center gap-4 border-b sticky top-0 z-10">
          <button onClick={() => setCurrentView('home')}><ArrowLeft/></button>
          <span className="font-bold flex-1 truncate">{selectedMachine.name}</span>
          <button onClick={delMachine} className="text-red-400"><Trash2 size={20}/></button>
        </header>
        <div className="flex-1 overflow-y-auto">
          <div className="h-48 bg-gray-200">{selectedMachine.photo && <img src={selectedMachine.photo} className="w-full h-full object-cover"/>}</div>
          <div className="p-4 bg-white shadow-sm -mt-4 rounded-t-2xl space-y-4">
            <div className="flex gap-2">
              <div className="flex-1 text-center"><label className="text-[10px] text-gray-400 font-bold">重量</label><input type="number" step="0.01" value={w} onChange={e=>setW(e.target.value)} className="w-full p-2 border rounded text-xl font-bold text-blue-600 text-center"/></div>
              <div className="flex-1 text-center"><label className="text-[10px] text-gray-400 font-bold">組數</label><input type="number" value={s} onChange={e=>setS(e.target.value)} className="w-full p-2 border rounded text-xl font-bold text-center"/></div>
              <div className="flex-1 text-center"><label className="text-[10px] text-gray-400 font-bold">次數</label><input type="number" value={r} onChange={e=>setR(e.target.value)} className="w-full p-2 border rounded text-xl font-bold text-center"/></div>
            </div>
            <button onClick={saveRecord} className="w-full bg-blue-600 text-white p-3 rounded-xl font-bold shadow-lg">儲存今日紀錄</button>
          </div>
          <div className="p-4 space-y-3">
            <h3 className="font-bold text-gray-400 text-sm">歷史紀錄</h3>
            {mRecords.map(rec => (
              <div key={rec.id} className="bg-white p-3 rounded-lg flex justify-between items-center shadow-sm">
                <div><div className="text-[10px] text-gray-400">{rec.date}</div><div className="font-bold text-gray-700 text-lg">{rec.weight} 單位</div></div>
                <div className="bg-gray-50 px-3 py-1 rounded-full text-xs font-bold">{rec.sets}x{rec.reps}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-100 flex justify-center">
      <div className="w-full max-w-md bg-white relative shadow-2xl overflow-hidden">
        {currentView === 'home' && <HomeView />}
        {currentView === 'history' && <HistoryView />}
        {currentView === 'add' && <AddView />}
        {currentView === 'detail' && <DetailView />}
      </div>
    </div>
  );
}