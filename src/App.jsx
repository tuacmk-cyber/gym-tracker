import React, { useState, useEffect, useRef } from 'react';
import { Camera, Plus, History, ArrowLeft, Image as ImageIcon, Dumbbell, Calendar, ChevronRight, CloudDownload, CloudUpload, FileSpreadsheet, Database } from 'lucide-react';

// --- 工具函數：壓縮圖片以節省空間 ---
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
        resolve(canvas.toDataURL('image/jpeg', 0.7));
      };
    };
  });
};

export default function App() {
  const [currentView, setCurrentView] = useState('home'); // 'home', 'add-machine', 'machine-detail', 'history', 'backup'
  const [activeTab, setActiveTab] = useState('上肢'); 
  const [machines, setMachines] = useState([]);
  const [records, setRecords] = useState([]);
  const [selectedMachine, setSelectedMachine] = useState(null);

  // --- 初始化載入資料 (LocalStorage) ---
  useEffect(() => {
    const savedMachines = localStorage.getItem('gym_machines');
    const savedRecords = localStorage.getItem('gym_records');
    if (savedMachines) setMachines(JSON.parse(savedMachines));
    if (savedRecords) setRecords(JSON.parse(savedRecords));
  }, []);

  // --- 資料有變動時，自動存入 LocalStorage ---
  useEffect(() => {
    localStorage.setItem('gym_machines', JSON.stringify(machines));
    localStorage.setItem('gym_records', JSON.stringify(records));
  }, [machines, records]);

  // --- 共用組件：底部導覽列 ---
  const BottomNav = () => (
    <div className="absolute bottom-0 left-0 right-0 bg-white border-t border-gray-200 flex justify-around p-2 pb-6 z-30 shadow-[0_-4px_15px_rgba(0,0,0,0.05)]">
      <button onClick={() => setCurrentView('home')} className={`flex flex-col items-center p-2 w-20 transition-colors ${currentView === 'home' ? 'text-blue-600' : 'text-gray-400'}`}>
        <Dumbbell size={24} />
        <span className="text-xs mt-1 font-bold">器材</span>
      </button>
      <button onClick={() => setCurrentView('history')} className={`flex flex-col items-center p-2 w-20 transition-colors ${currentView === 'history' ? 'text-blue-600' : 'text-gray-400'}`}>
        <Calendar size={24} />
        <span className="text-xs mt-1 font-bold">日誌</span>
      </button>
      <button onClick={() => setCurrentView('backup')} className={`flex flex-col items-center p-2 w-20 transition-colors ${currentView === 'backup' ? 'text-blue-600' : 'text-gray-400'}`}>
        <Database size={24} />
        <span className="text-xs mt-1 font-bold">資料管理</span>
      </button>
    </div>
  );

  // --- 畫面組件：首頁 (器材列表) ---
  const HomeView = () => {
    const filteredMachines = machines.filter(m => m.category === activeTab);

    return (
      <div className="flex flex-col h-screen bg-gray-50 max-w-md mx-auto shadow-xl relative">
        <header className="bg-blue-600 text-white p-4 shadow-md z-10">
          <h1 className="text-xl font-bold text-center">我的健身器材</h1>
        </header>

        <div className="flex bg-white shadow-sm z-10">
          <button className={`flex-1 py-3 font-medium text-center ${activeTab === '上肢' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-500'}`} onClick={() => setActiveTab('上肢')}>💪 上肢訓練</button>
          <button className={`flex-1 py-3 font-medium text-center ${activeTab === '下肢' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-500'}`} onClick={() => setActiveTab('下肢')}>🦵 下肢訓練</button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3 pb-32">
          {filteredMachines.length === 0 ? (
            <div className="text-center text-gray-400 mt-20">
              <Dumbbell className="mx-auto h-12 w-12 mb-2 opacity-50" />
              <p>還沒有新增任何{activeTab}器材</p>
            </div>
          ) : (
            filteredMachines.map(machine => {
              const machineRecords = records.filter(r => r.machineId === machine.id).sort((a, b) => new Date(b.date) - new Date(a.date));
              const lastRecord = machineRecords.length > 0 ? machineRecords[0] : null;

              return (
                <div key={machine.id} className="bg-white p-3 rounded-xl shadow-sm flex items-center gap-4 active:scale-95 transition-transform cursor-pointer" onClick={() => { setSelectedMachine(machine); setCurrentView('machine-detail'); }}>
                  <div className="h-16 w-16 bg-gray-200 rounded-lg overflow-hidden flex-shrink-0">
                    {machine.photo ? <img src={machine.photo} alt={machine.name} className="h-full w-full object-cover" /> : <div className="h-full w-full flex items-center justify-center text-gray-400"><ImageIcon size={24} /></div>}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-gray-800 text-lg truncate">{machine.name}</h3>
                    {lastRecord ? <p className="text-sm text-gray-500 mt-1 flex items-center gap-1"><History size={14} /> 上次: {lastRecord.weight} 單位</p> : <p className="text-sm text-gray-400 mt-1">尚無訓練紀錄</p>}
                  </div>
                  <ChevronRight className="text-gray-400" size={20} />
                </div>
              );
            })
          )}
        </div>
        <button className="absolute bottom-24 right-6 bg-blue-600 text-white rounded-full p-4 shadow-lg active:bg-blue-700 transition-colors z-20" onClick={() => setCurrentView('add-machine')}><Plus size={24} /></button>
        <BottomNav />
      </div>
    );
  };

  // --- 畫面組件：總訓練日誌 ---
  const HistoryView = () => {
    const groupedRecords = records.reduce((acc, record) => {
      if (!acc[record.date]) acc[record.date] = [];
      acc[record.date].push(record);
      return acc;
    }, {});
    const sortedDates = Object.keys(groupedRecords).sort((a, b) => new Date(b) - new Date(a));

    return (
      <div className="flex flex-col h-screen bg-gray-50 max-w-md mx-auto shadow-xl relative">
        <header className="bg-blue-600 text-white p-4 shadow-md z-10">
          <h1 className="text-xl font-bold text-center">歷史訓練日誌</h1>
        </header>
        <div className="flex-1 overflow-y-auto p-4 space-y-6 pb-32">
          {sortedDates.length === 0 ? (
            <div className="text-center text-gray-400 mt-20"><History className="mx-auto h-12 w-12 mb-2 opacity-50" /><p>目前還沒有任何紀錄</p></div>
          ) : (
            sortedDates.map(date => {
              const categoriesDone = [...new Set(groupedRecords[date].map(record => {
                const machine = machines.find(m => m.id === record.machineId);
                return machine ? machine.category : null;
              }).filter(Boolean))];

              return (
                <div key={date} className="bg-white rounded-xl shadow-sm overflow-hidden border border-gray-100">
                  <div className="bg-gray-100 p-3 border-b border-gray-200 flex justify-between items-center">
                    <h2 className="font-bold text-gray-800 flex items-center gap-2"><Calendar size={18} className="text-blue-600"/> {date}</h2>
                    <div className="flex gap-1">{categoriesDone.map(cat => <span key={cat} className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-md font-medium">{cat}</span>)}</div>
                  </div>
                  <div className="p-3 space-y-3">
                    {groupedRecords[date].map(record => {
                      const machine = machines.find(m => m.id === record.machineId);
                      return (
                        <div key={record.id} className="flex justify-between items-center border-b border-gray-50 last:border-0 pb-2 last:pb-0">
                          <div className="flex items-center gap-3">
                            <div className="h-10 w-10 bg-gray-200 rounded-md overflow-hidden flex-shrink-0">
                               {machine?.photo ? <img src={machine.photo} alt={machine.name} className="h-full w-full object-cover" /> : <Dumbbell size={20} className="text-gray-400 m-auto h-full" />}
                            </div>
                            <div>
                              <div className="font-bold text-gray-700 text-sm">{machine ? machine.name : '已刪除的器材'}</div>
                              <div className="text-xs text-gray-500 font-medium">{record.weight} 單位</div>
                            </div>
                          </div>
                          <div className="bg-blue-50 text-blue-700 px-3 py-1.5 rounded-lg text-sm font-bold">{record.sets} <span className="text-xs font-normal">輪</span> × {record.reps} <span className="text-xs font-normal">次</span></div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>
        <BottomNav />
      </div>
    );
  };

  // --- 畫面組件：資料管理 (備份/匯出) ---
  const BackupView = () => {
    const fileImportRef = useRef(null);

    // 匯出 JSON 備份檔
    const handleExportBackup = () => {
      const data = { machines, records };
      const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `GymBackup_${new Date().toISOString().split('T')[0]}.json`;
      a.click();
    };

    // 匯入 JSON 備份檔
    const handleImportBackup = (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const data = JSON.parse(event.target.result);
          if (data.machines && data.records) {
            setMachines(data.machines);
            setRecords(data.records);
            alert('成功匯入備份資料！');
          } else {
            alert('檔案格式不正確，請確認是正確的備份檔。');
          }
        } catch (err) {
          alert('讀取檔案失敗。');
        }
      };
      reader.readAsText(file);
    };

    // 匯出 CSV (讓 Google 試算表可以讀取)
    const handleExportCSV = () => {
      let csv = "\uFEFF日期,部位,器材名稱,重量(單位),組數(輪),次數\n"; // \uFEFF 解決 Excel 中文亂碼
      
      const sortedRecords = [...records].sort((a, b) => new Date(b.date) - new Date(a.date));
      sortedRecords.forEach(r => {
        const m = machines.find(mac => mac.id === r.machineId);
        const mName = m ? m.name.replace(/,/g, "，") : "已刪除器材"; // 避免名稱內的逗號破壞 csv
        const mCat = m ? m.category : "";
        csv += `${r.date},${mCat},${mName},${r.weight},${r.sets},${r.reps}\n`;
      });

      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `GymRecords_Excel_${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
    };

    return (
      <div className="flex flex-col h-screen bg-gray-50 max-w-md mx-auto shadow-xl relative">
        <header className="bg-blue-600 text-white p-4 shadow-md z-10">
          <h1 className="text-xl font-bold text-center">資料管理與備份</h1>
        </header>
        <div className="flex-1 overflow-y-auto p-6 space-y-8 pb-32">
          
          <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
            <h2 className="font-bold text-gray-800 mb-2 flex items-center gap-2"><CloudDownload className="text-blue-500"/> 備份到雲端硬碟</h2>
            <p className="text-sm text-gray-500 mb-4">將完整的器材照片與紀錄下載成備份檔。建議定期匯出並上傳到您的 Google 雲端硬碟妥善保存。</p>
            <button onClick={handleExportBackup} className="w-full bg-blue-50 text-blue-700 font-bold py-3 rounded-lg border border-blue-200 active:bg-blue-100 transition-colors">
              下載完整備份檔 (.json)
            </button>
          </div>

          <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
            <h2 className="font-bold text-gray-800 mb-2 flex items-center gap-2"><CloudUpload className="text-green-500"/> 從雲端硬碟還原</h2>
            <p className="text-sm text-gray-500 mb-4">換手機或清理快取後，從 Google 雲端硬碟下載之前的備份檔，並在這裡匯入。</p>
            <input type="file" accept=".json" ref={fileImportRef} className="hidden" onChange={handleImportBackup} />
            <button onClick={() => fileImportRef.current.click()} className="w-full bg-green-50 text-green-700 font-bold py-3 rounded-lg border border-green-200 active:bg-green-100 transition-colors">
              匯入備份檔還原資料
            </button>
          </div>

          <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
            <h2 className="font-bold text-gray-800 mb-2 flex items-center gap-2"><FileSpreadsheet className="text-yellow-600"/> 匯出表格 (Google 試算表)</h2>
            <p className="text-sm text-gray-500 mb-4">將所有的訓練紀錄轉換成表格格式，你可以直接上傳到 Google 雲端硬碟並用試算表開啟查看。</p>
            <button onClick={handleExportCSV} className="w-full bg-yellow-50 text-yellow-700 font-bold py-3 rounded-lg border border-yellow-200 active:bg-yellow-100 transition-colors">
              匯出訓練紀錄 (.csv)
            </button>
          </div>

        </div>
        <BottomNav />
      </div>
    );
  };

  // --- 畫面組件：新增器材 ---
  const AddMachineView = () => {
    const [name, setName] = useState('');
    const [category, setCategory] = useState(activeTab);
    const [photo, setPhoto] = useState(null);
    const fileInputRef = useRef(null);

    const handlePhotoUpload = async (e) => {
      const file = e.target.files[0];
      if (file) {
        const compressedDataUrl = await compressImage(file);
        setPhoto(compressedDataUrl);
      }
    };

    const handleSave = () => {
      if (!name.trim()) return alert('請輸入器材名稱');
      const newMachine = { id: Date.now().toString(), name, category, photo };
      setMachines([...machines, newMachine]);
      setCurrentView('home');
    };

    return (
      <div className="flex flex-col h-screen bg-gray-50 max-w-md mx-auto shadow-xl">
        <header className="bg-white p-4 shadow-sm flex items-center gap-4">
          <button onClick={() => setCurrentView('home')} className="p-2 -ml-2 text-gray-600"><ArrowLeft size={24} /></button>
          <h1 className="text-xl font-bold flex-1">新增器材</h1>
          <button onClick={handleSave} className="text-blue-600 font-bold px-2">儲存</button>
        </header>
        <div className="p-6 space-y-6 flex-1 overflow-y-auto">
          <div className="space-y-2">
            <label className="block font-medium text-gray-700">器材照片</label>
            <div className="border-2 border-dashed border-gray-300 rounded-xl h-48 flex flex-col items-center justify-center bg-gray-100 relative overflow-hidden cursor-pointer" onClick={() => fileInputRef.current.click()}>
              {photo ? <img src={photo} alt="預覽" className="absolute inset-0 w-full h-full object-cover" /> : <><Camera size={40} className="text-gray-400 mb-2" /><span className="text-gray-500 text-sm">點擊拍照</span></>}
            </div>
            <input type="file" accept="image/*" capture="environment" ref={fileInputRef} className="hidden" onChange={handlePhotoUpload} />
          </div>
          <div className="space-y-2">
            <label className="block font-medium text-gray-700">器材名稱 / 暱稱</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="例如：角落-滑輪下拉" className="w-full p-3 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div className="space-y-2">
            <label className="block font-medium text-gray-700">部位</label>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 bg-white px-4 py-3 border border-gray-200 rounded-lg flex-1 cursor-pointer"><input type="radio" checked={category === '上肢'} onChange={() => setCategory('上肢')} className="text-blue-600" /> 上肢</label>
              <label className="flex items-center gap-2 bg-white px-4 py-3 border border-gray-200 rounded-lg flex-1 cursor-pointer"><input type="radio" checked={category === '下肢'} onChange={() => setCategory('下肢')} className="text-blue-600" /> 下肢</label>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // --- 畫面組件：器材詳情與紀錄 ---
  const MachineDetailView = () => {
    const [weight, setWeight] = useState('');
    const [sets, setSets] = useState('4');
    const [reps, setReps] = useState('10');
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);

    const machineRecords = records.filter(r => r.machineId === selectedMachine.id).sort((a, b) => new Date(b.date) - new Date(a.date));

    useEffect(() => {
      if (machineRecords.length > 0 && !weight) {
        setWeight(machineRecords[0].weight.toString());
        setSets(machineRecords[0].sets.toString());
        setReps(machineRecords[0].reps.toString());
      }
    }, [machineRecords]);

    const handleAddRecord = () => {
      if (!weight) return alert('請輸入重量');
      const newRecord = { id: Date.now().toString(), machineId: selectedMachine.id, date, weight: parseFloat(weight), sets: parseInt(sets), reps: parseInt(reps) };
      setRecords([newRecord, ...records]);
      setDate(new Date().toISOString().split('T')[0]);
      alert('紀錄成功！');
    };

    const handleDeleteRecord = (recordId) => {
      if(window.confirm('確定要刪除這筆紀錄嗎？')){
        setRecords(records.filter(r => r.id !== recordId));
      }
    }

    return (
      <div className="flex flex-col h-screen bg-gray-50 max-w-md mx-auto shadow-xl">
        <header className="bg-white p-4 shadow-sm flex items-center gap-4 sticky top-0 z-20">
          <button onClick={() => setCurrentView('home')} className="p-2 -ml-2 text-gray-600"><ArrowLeft size={24} /></button>
          <h1 className="text-xl font-bold flex-1 truncate">{selectedMachine.name}</h1>
        </header>
        <div className="flex-1 overflow-y-auto">
          <div className="w-full h-64 bg-gray-200 relative">
            {selectedMachine.photo ? <img src={selectedMachine.photo} alt={selectedMachine.name} className="w-full h-full object-cover" /> : <div className="w-full h-full flex flex-col items-center justify-center text-gray-400"><ImageIcon size={48} className="mb-2" /><span>沒有照片</span></div>}
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-4"><span className="bg-blue-600 text-white text-xs px-2 py-1 rounded-md">{selectedMachine.category}</span></div>
          </div>
          <div className="p-4 bg-white shadow-sm mb-4 relative z-10 -mt-2 rounded-t-xl">
            <h2 className="font-bold text-gray-800 mb-4 flex items-center gap-2"><Plus size={18}/> 新增今日紀錄</h2>
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Calendar className="text-gray-400" size={20} /><input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="flex-1 p-2 border border-gray-300 rounded-lg font-medium text-gray-700" />
              </div>
              <div className="flex gap-3">
                <div className="flex-1 space-y-1">
                  <label className="text-xs text-gray-500 font-bold">重量 (kg/lbs)</label>
                  <input type="number" step="0.5" value={weight} onChange={(e) => setWeight(e.target.value)} placeholder="例如: 16.5" className="w-full p-2 border border-gray-300 rounded-lg text-lg text-center font-bold text-gray-800" />
                </div>
                <div className="flex-1 space-y-1">
                  <label className="text-xs text-gray-500 font-bold">組數 (輪)</label>
                  <select value={sets} onChange={(e) => setSets(e.target.value)} className="w-full p-2 border border-gray-300 rounded-lg text-lg bg-white font-bold text-gray-800">{[3, 4, 5, 6].map(num => <option key={num} value={num}>{num} 輪</option>)}</select>
                </div>
                <div className="flex-1 space-y-1">
                  <label className="text-xs text-gray-500 font-bold">次數</label>
                  <select value={reps} onChange={(e) => setReps(e.target.value)} className="w-full p-2 border border-gray-300 rounded-lg text-lg bg-white font-bold text-gray-800">{[6, 8, 10, 12, 15, 20].map(num => <option key={num} value={num}>{num} 次</option>)}</select>
                </div>
              </div>
              <button onClick={handleAddRecord} className="w-full bg-blue-600 text-white font-bold py-3 rounded-xl active:bg-blue-700 transition-colors flex items-center justify-center gap-2">儲存紀錄</button>
            </div>
          </div>
          <div className="p-4">
            <h2 className="font-bold text-gray-800 mb-3 flex items-center gap-2"><History size={18}/> 此器材的歷史紀錄</h2>
            {machineRecords.length === 0 ? <p className="text-center text-gray-400 py-6">目前還沒有這台機器的紀錄喔！</p> : (
              <div className="space-y-3 pb-8">
                {machineRecords.map(record => (
                  <div key={record.id} className="bg-white p-3 rounded-lg shadow-sm border border-gray-100 flex justify-between items-center">
                    <div>
                      <div className="text-sm font-bold text-gray-500 mb-1">{record.date}</div>
                      <div className="text-lg font-bold text-gray-800">{record.weight} <span className="text-sm font-normal text-gray-500">單位</span></div>
                    </div>
                    <div className="text-right">
                      <div className="bg-gray-100 text-gray-700 px-3 py-1 rounded-full text-sm font-medium">{record.sets} 輪 × {record.reps} 次</div>
                      <button onClick={() => handleDeleteRecord(record.id)} className="text-xs text-red-400 mt-2 underline block w-full text-right">刪除</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-200 font-sans flex justify-center">
      <div className="w-full max-w-md bg-white relative shadow-xl overflow-hidden">
        {currentView === 'home' && <HomeView />}
        {currentView === 'history' && <HistoryView />}
        {currentView === 'backup' && <BackupView />}
        {currentView === 'add-machine' && <AddMachineView />}
        {currentView === 'machine-detail' && <MachineDetailView />}
      </div>
    </div>
  );
}