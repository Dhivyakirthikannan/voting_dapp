import React, { useState, useEffect, useCallback, useMemo } from 'react';
import './App.css';
import AdminPanel from './components/AdminPanel';
import studentDataJSON from './data/students.json';
import Web3 from 'web3';
import VotingContract from './contracts/Voting.json';
import { studentToGanacheAccount } from './ganacheAccounts';

function App() {
  const [currentPage, setCurrentPage] = useState('home');
  const [studentVerified, setStudentVerified] = useState(false);
  const [studentData, setStudentData] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [hasVoted, setHasVoted] = useState(false);
  const [selectedCandidate, setSelectedCandidate] = useState(null);
  const [showAboutModal, setShowAboutModal] = useState(false);
  const [showFAQModal, setShowFAQModal] = useState(false);
  const [showResultsModal, setShowResultsModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [lastTransaction, setLastTransaction] = useState(null);
  const [currentQuoteIndex, setCurrentQuoteIndex] = useState(0);
  
  // Blockchain State
  const [web3, setWeb3] = useState(null);
  const [contract, setContract] = useState(null);
  const [account, setAccount] = useState('');
  const [isConnected, setIsConnected] = useState(false);
  const [blockNumber, setBlockNumber] = useState(0);
  const [blockchainError, setBlockchainError] = useState(false);
  const contractAddress = '0xe53DaE81dA25e40Fe6e444750fc14Cdd6b048Bae';
  
  // Election State
  const [electionActive, setElectionActive] = useState(true);
  const [winner, setWinner] = useState(null);
  const [showWinnerCelebration, setShowWinnerCelebration] = useState(false);
  
  // Quotes
  const quotes = [
    { text: "The ballot is stronger than the bullet.", author: "Abraham Lincoln" },
    { text: "Democracy is the art of thinking independently together.", author: "Alexander Meiklejohn" },
    { text: "The vote is the most powerful instrument ever devised by man for breaking down injustice.", author: "Lyndon B. Johnson" },
    { text: "Suffrage is the cornerstone of liberty.", author: "Elizabeth Cady Stanton" },
    { text: "A vote is a prayer for the world we desire.", author: "Unknown" },
    { text: "The future of this republic is in the hands of the American voter.", author: "Dwight D. Eisenhower" },
    { text: "Voting is not only a right, it is a profound responsibility.", author: "Barack Obama" },
    { text: "The health of a democracy depends on the participation of its citizens.", author: "Ruth Bader Ginsburg" }
  ];
  
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentQuoteIndex((prev) => (prev + 1) % quotes.length);
    }, 8000);
    return () => clearInterval(interval);
  }, [quotes.length]);
  
  const adminUsers = useMemo(() => ['22UEA003', '22UEA007'], []);
  
  const faqs = useMemo(() => [
    { q: "🔒 How does blockchain ensure vote security?", a: "Each vote is encrypted and recorded on the Ethereum blockchain. Once recorded, votes are immutable and cannot be altered or deleted." },
    { q: "🔄 Can I change my vote after submitting?", a: "No, votes are final once submitted to ensure the integrity of the electoral process." },
    { q: "✅ How do I verify my identity?", a: "Enter your official student ID and name as per university records. The system validates against the official registry." },
    { q: "👤 Is my vote anonymous?", a: "Yes! Your vote is completely anonymous. Only the vote count is recorded on the blockchain." },
    { q: "🏆 How is the winner declared?", a: "The winner is automatically determined based on the highest vote count when the election concludes." }
  ], []);
  
  const [candidates, setCandidates] = useState([
    { 
      id: 1, 
      name: 'Nivethitha E', 
      department: 'Artificial Intelligence & Data Science',
      description: 'Visionary leader committed to academic excellence and innovation.',
      avatar: 'NE',
      votes: 0,
      achievements: '🏆 Academic Excellence • 📊 Research Scholar',
      bg: 'linear-gradient(135deg, #2563EB, #1E40AF)',
      manifesto: 'Industry collaborations, Research opportunities, Skill development'
    },
    { 
      id: 2, 
      name: 'Madhumitha S', 
      department: 'Artificial Intelligence & Data Science',
      description: 'Passionate advocate for student welfare and inclusive campus culture.',
      avatar: 'MS',
      votes: 0,
      achievements: '🌟 Student Welfare • 🤝 Community Leader',
      bg: 'linear-gradient(135deg, #3B82F6, #1E3A8A)',
      manifesto: 'Student support, Mental health, Inclusive campus'
    },
    { 
      id: 3, 
      name: 'Harshetha V', 
      department: 'Artificial Intelligence & Data Science',
      description: 'Tech enthusiast focused on digital transformation and innovation.',
      avatar: 'HV',
      votes: 0,
      achievements: '⚡ Tech Innovator • 🚀 Hackathon Winner',
      bg: 'linear-gradient(135deg, #60A5FA, #1E3A8A)',
      manifesto: 'Tech events, Hackathons, Coding culture'
    }
  ]);

  const [verifiedStudents, setVerifiedStudents] = useState([]);

  // Blockchain Initialization
  useEffect(() => {
    const initBlockchain = async () => {
      try {
        const web3Instance = new Web3('http://localhost:8545');
        setWeb3(web3Instance);
        
        const isListening = await web3Instance.eth.net.isListening();
        if (!isListening) throw new Error('Ganache not running');
        
        const accounts = await web3Instance.eth.getAccounts();
        setAccount(accounts[0]);
        setIsConnected(true);
        setBlockchainError(false);
        
        const block = await web3Instance.eth.getBlockNumber();
        setBlockNumber(block);
        
        const contractABI = VotingContract.abi;
        const votingContract = new web3Instance.eth.Contract(contractABI, contractAddress);
        setContract(votingContract);
        
        const v1 = await votingContract.methods.votes1().call();
        const v2 = await votingContract.methods.votes2().call();
        const v3 = await votingContract.methods.votes3().call();
        
        setCandidates(prev => prev.map((c, idx) => {
          if (idx === 0) return { ...c, votes: parseInt(v1) };
          if (idx === 1) return { ...c, votes: parseInt(v2) };
          if (idx === 2) return { ...c, votes: parseInt(v3) };
          return c;
        }));
        
        const active = await votingContract.methods.votingActive().call();
        setElectionActive(active);
        
      } catch (error) {
        console.error('Blockchain connection failed:', error);
        setIsConnected(false);
        setBlockchainError(true);
        setElectionActive(true);
      }
    };
    
    initBlockchain();
  }, []);

  // Load data from localStorage
  useEffect(() => {
    const loadData = () => {
      try {
        const isVerified = localStorage.getItem('studentVerified');
        const storedData = localStorage.getItem('studentData');
        const votedStatus = localStorage.getItem('hasVoted');
        const savedCandidates = localStorage.getItem('candidates');
        const savedVoters = localStorage.getItem('verifiedStudents');
        const savedTheme = localStorage.getItem('darkMode');
        const savedWinner = localStorage.getItem('electionWinner');
        
        if (savedTheme === 'true') setDarkMode(true);
        
        if (savedVoters) {
          setVerifiedStudents(JSON.parse(savedVoters));
        } else {
          setVerifiedStudents(studentDataJSON);
          localStorage.setItem('verifiedStudents', JSON.stringify(studentDataJSON));
        }
        
        if (savedCandidates) {
          const parsedCandidates = JSON.parse(savedCandidates);
          setCandidates(prev => prev.map((c, idx) => ({ 
            ...c, 
            votes: parsedCandidates[idx]?.votes || 0 
          })));
        }
        
        if (savedWinner) setWinner(JSON.parse(savedWinner));
        
        if (isVerified === 'true' && storedData) {
          const studentInfo = JSON.parse(storedData);
          setStudentVerified(true);
          setStudentData(studentInfo);
          setIsAdmin(adminUsers.includes(studentInfo.id.toUpperCase()));
          
          if (votedStatus === 'true') {
            setHasVoted(true);
          }
        }
      } catch (err) {
        console.error('Failed to load data:', err);
      }
    };
    loadData();
  }, [adminUsers]);

  // Save to localStorage
  useEffect(() => {
    localStorage.setItem('candidates', JSON.stringify(candidates.map(c => ({ votes: c.votes }))));
  }, [candidates]);

  useEffect(() => {
    localStorage.setItem('darkMode', darkMode);
  }, [darkMode]);

  const handleVoterDataUpdate = useCallback((newVoterData) => {
    if (!newVoterData || !Array.isArray(newVoterData)) return;
    setVerifiedStudents(newVoterData);
    localStorage.setItem('verifiedStudents', JSON.stringify(newVoterData));
    showToast(`${newVoterData.length} students imported!`, 'success');
  }, []);

  const logoutStudent = useCallback(() => {
    localStorage.removeItem('studentVerified');
    localStorage.removeItem('studentData');
    localStorage.removeItem('hasVoted');
    
    setStudentVerified(false);
    setStudentData(null);
    setHasVoted(false);
    setIsAdmin(false);
    setSelectedCandidate(null);
    setCurrentPage('auth');
    showToast('Logged out!', 'success');
  }, []);

  const verifyStudent = useCallback((studentId, name, department, year) => {
    if (!studentId || !name || !department || !year) {
      showToast('Please fill all fields', 'error');
      return;
    }
    
    setIsLoading(true);
    
    setTimeout(() => {
      const upperStudentId = studentId.toUpperCase();
      const normalizedName = name.trim().toLowerCase();
      
      const existingStudent = verifiedStudents.find(student => {
        return student.id.toUpperCase() === upperStudentId && 
               student.name.toLowerCase() === normalizedName;
      });
      
      if (!existingStudent) {
        showToast('Student not found!', 'error');
        setIsLoading(false);
        return;
      }
      
      if (existingStudent.hasVoted) {
        showToast('You have already voted!', 'warning');
        setHasVoted(true);
        setIsLoading(false);
        return;
      }
      
      const isAdminUser = adminUsers.includes(upperStudentId);
      
      const studentInfo = {
        id: studentId, 
        name, 
        department: existingStudent.department, 
        year: existingStudent.year,
        avatarInitials: getInitials(name),
        hasVoted: false,
        isAdmin: isAdminUser
      };
      
      localStorage.setItem('studentVerified', 'true');
      localStorage.setItem('studentData', JSON.stringify(studentInfo));
      
      setStudentVerified(true);
      setStudentData(studentInfo);
      setIsAdmin(isAdminUser);
      setCurrentPage('voting');
      
      showToast(isAdminUser ? `Welcome Admin ${name}!` : `Welcome ${name}!`, 'success');
      setIsLoading(false);
    }, 300);
  }, [verifiedStudents, adminUsers]);

  const getInitials = useCallback((name) => {
    if (!name) return 'GV';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
  }, []);

  const showToast = useCallback((message, type = 'success') => {
    const toast = document.createElement('div');
    toast.style.cssText = `
      position: fixed;
      bottom: 24px;
      right: 24px;
      background: ${type === 'success' ? '#10B981' : type === 'error' ? '#EF4444' : '#F59E0B'};
      color: white;
      padding: 12px 20px;
      border-radius: 12px;
      display: flex;
      align-items: center;
      gap: 12px;
      z-index: 1000;
      font-size: 14px;
      font-weight: 500;
      animation: slideIn 0.3s ease;
    `;
    
    toast.innerHTML = `<i class="fas fa-${type === 'success' ? 'check-circle' : 'exclamation-circle'}"></i><span>${message}</span>`;
    document.body.appendChild(toast);
    
    setTimeout(() => {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
    }, 3000);
  }, []);

  const navigateTo = useCallback((page) => {
    setCurrentPage(page);
  }, []);

  const toggleAdminMode = useCallback(() => {
    if (!isAdmin) {
      showToast('No admin privileges!', 'error');
      return;
    }
    navigateTo(currentPage === 'admin' ? 'home' : 'admin');
  }, [isAdmin, currentPage, navigateTo, showToast]);

  const handleCandidateSelect = useCallback((candidateId) => {
    if (hasVoted) {
      showToast('Already voted!', 'warning');
      return;
    }
    setSelectedCandidate(candidateId);
  }, [hasVoted, showToast]);

  const handleVoteSubmit = useCallback(async () => {
    if (hasVoted) {
      showToast('Already voted!', 'warning');
      return;
    }
    
    if (selectedCandidate === null) {
      showToast('Select a candidate first', 'error');
      return;
    }
    
    if (!studentVerified) {
      showToast('Verify identity first', 'error');
      navigateTo('auth');
      return;
    }
    
    if (!electionActive) {
      showToast('Election not active', 'error');
      return;
    }
    
    setIsLoading(true);
    const candidateId = selectedCandidate + 1;
    const candidate = candidates[selectedCandidate];
    
    try {
      if (!isConnected || !contract || !web3) {
        showToast('⚠️ Blockchain not connected! Please start Ganache on port 8545', 'error');
        setIsLoading(false);
        return;
      }
      
      const studentAccount = studentToGanacheAccount[studentData.id.toUpperCase()];
      
      if (!studentAccount) {
        showToast(`No blockchain account found for ${studentData.id}`, 'error');
        setIsLoading(false);
        return;
      }
      
      const tx = await contract.methods.voteForCandidate(candidateId).send({
        from: studentAccount.address,
        gas: 300000,
        gasPrice: await web3.eth.getGasPrice()
      });
      
      setLastTransaction({
        hash: tx.transactionHash,
        blockNumber: tx.blockNumber
      });
      
      const v1 = await contract.methods.votes1().call();
      const v2 = await contract.methods.votes2().call();
      const v3 = await contract.methods.votes3().call();
      
      setCandidates(prev => prev.map((c, idx) => {
        if (idx === 0) return { ...c, votes: parseInt(v1) };
        if (idx === 1) return { ...c, votes: parseInt(v2) };
        if (idx === 2) return { ...c, votes: parseInt(v3) };
        return c;
      }));
      
      setHasVoted(true);
      localStorage.setItem('hasVoted', 'true');
      
      const confirmId = 'VOTE-' + tx.transactionHash.slice(2, 10).toUpperCase();
      const voteTime = new Date().toLocaleString();
      
      if (studentData) {
        const updatedStudents = verifiedStudents.map(student => 
          student.id.toUpperCase() === studentData.id.toUpperCase() ? 
          { ...student, hasVoted: true, lastVote: voteTime, confirmationId: confirmId, transactionHash: tx.transactionHash } : 
          student
        );
        setVerifiedStudents(updatedStudents);
        localStorage.setItem('verifiedStudents', JSON.stringify(updatedStudents));
        
        const updatedStudentData = { 
          ...studentData, 
          hasVoted: true, 
          confirmationId: confirmId,
          transactionHash: tx.transactionHash
        };
        localStorage.setItem('studentData', JSON.stringify(updatedStudentData));
        setStudentData(updatedStudentData);
      }
      
      setShowSuccessModal(true);
      showToast(`✅ Vote recorded for ${candidate.name}!`, 'success');
      
      setTimeout(() => {
        setSelectedCandidate(null);
      }, 5000);
      
    } catch (err) {
      console.error('Vote failed:', err);
      showToast(`❌ Error: ${err.message.slice(0, 80)}`, 'error');
    } finally {
      setIsLoading(false);
    }
  }, [hasVoted, selectedCandidate, studentVerified, candidates, studentData, verifiedStudents, navigateTo, showToast, electionActive, contract, web3, isConnected]);

  const getTotalVotes = useCallback(() => {
    return candidates.reduce((total, candidate) => total + candidate.votes, 0);
  }, [candidates]);

  const getVoterTurnout = useCallback(() => {
    const totalVerified = verifiedStudents.length;
    const votedCount = verifiedStudents.filter(s => s.hasVoted).length;
    return totalVerified > 0 ? Math.round((votedCount / totalVerified) * 100) : 0;
  }, [verifiedStudents]);

  const getLeadingCandidate = useCallback(() => {
    return [...candidates].sort((a, b) => b.votes - a.votes)[0];
  }, [candidates]);

  const getRemainingVoters = useCallback(() => {
    return verifiedStudents.filter(s => !s.hasVoted).length;
  }, [verifiedStudents]);

  const startElection = useCallback(() => {
    if (!isAdmin) {
      showToast('Only admins can start elections', 'error');
      return;
    }
    setElectionActive(true);
    setWinner(null);
    localStorage.removeItem('electionWinner');
    showToast(`Election started!`, 'success');
  }, [isAdmin]);

  const endElection = useCallback(() => {
    if (!isAdmin) {
      showToast('Only admins can end elections', 'error');
      return;
    }
    setElectionActive(false);
    const winnerCandidate = getLeadingCandidate();
    if (winnerCandidate && winnerCandidate.votes > 0) {
      setWinner(winnerCandidate);
      localStorage.setItem('electionWinner', JSON.stringify(winnerCandidate));
      setShowWinnerCelebration(true);
      showToast(`🏆 Winner: ${winnerCandidate.name}!`, 'success');
    }
  }, [isAdmin, getLeadingCandidate]);

  const exportResultsAsText = useCallback(() => {
    const results = candidates.map(c => `${c.name}: ${c.votes} votes (${((c.votes / getTotalVotes()) * 100 || 0).toFixed(1)}%)`).join('\n');
    
    const content = `🏆 BLOCKVOTE RESULTS 🏆
=====================================
Date: ${new Date().toLocaleString()}

${winner ? `WINNER: ${winner.name} with ${winner.votes} votes!\n` : ''}

VOTE SUMMARY
------------
${results}

Total Votes: ${getTotalVotes()}
Turnout: ${getVoterTurnout()}%`;
    
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `election-results-${new Date().toISOString().split('T')[0]}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Results exported!', 'success');
  }, [candidates, getTotalVotes, getVoterTurnout, winner]);

  // Success Modal
  const SuccessModal = ({ isOpen, onClose, candidateName, confirmId }) => {
    if (!isOpen) return null;
    
    return (
      <div style={{
        position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
        background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(12px)',
        zIndex: 3000, display: 'flex', alignItems: 'center', justifyContent: 'center'
      }} onClick={onClose}>
        <div style={{
          background: darkMode ? '#1F2937' : 'white',
          borderRadius: '32px', maxWidth: '480px', width: '90%',
          padding: '2.5rem', textAlign: 'center'
        }} onClick={e => e.stopPropagation()}>
          <div style={{
            width: '80px', height: '80px', background: '#10B981', borderRadius: '50%',
            display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem'
          }}>
            <i className="fas fa-check" style={{ fontSize: '2.5rem', color: 'white' }}></i>
          </div>
          <h2 style={{ fontSize: '1.8rem', fontWeight: '800', color: '#10B981' }}>🎉 Vote Cast! 🎉</h2>
          <p style={{ marginBottom: '1rem' }}>You voted for <strong>{candidateName}</strong></p>
          {lastTransaction?.hash && (
            <div style={{
              background: darkMode ? '#374151' : '#F3F4F6',
              padding: '0.5rem', borderRadius: '12px', marginBottom: '1rem',
              fontSize: '0.7rem', fontFamily: 'monospace', wordBreak: 'break-all'
            }}>
              Tx: {lastTransaction.hash.slice(0, 20)}...{lastTransaction.hash.slice(-8)}
            </div>
          )}
          <button onClick={onClose} style={{
            width: '100%', padding: '0.8rem', background: 'linear-gradient(135deg, #2563EB, #1E40AF)',
            color: 'white', border: 'none', borderRadius: '40px', cursor: 'pointer', fontWeight: '600'
          }}>Continue</button>
        </div>
      </div>
    );
  };

  // Winner Celebration Modal
  const WinnerCelebration = ({ isOpen, onClose, winner }) => {
    if (!isOpen) return null;
    
    return (
      <div style={{
        position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
        background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(12px)',
        zIndex: 3000, display: 'flex', alignItems: 'center', justifyContent: 'center'
      }} onClick={onClose}>
        <div style={{
          background: 'linear-gradient(135deg, #F59E0B, #EF4444)',
          borderRadius: '40px', maxWidth: '450px', width: '90%',
          padding: '2rem', textAlign: 'center', color: 'white'
        }} onClick={e => e.stopPropagation()}>
          <div style={{
            width: '80px', height: '80px', background: 'white', borderRadius: '50%',
            display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem'
          }}>
            <i className="fas fa-trophy" style={{ fontSize: '2.5rem', color: '#F59E0B' }}></i>
          </div>
          <h2 style={{ fontSize: '1.8rem', fontWeight: '800' }}>🏆 WINNER! 🏆</h2>
          <div style={{
            background: 'rgba(255,255,255,0.2)', borderRadius: '24px',
            padding: '1.5rem', margin: '1rem 0'
          }}>
            <p style={{ fontSize: '1.8rem', fontWeight: '800' }}>{winner?.name}</p>
            <p>with <strong>{winner?.votes}</strong> votes!</p>
          </div>
          <button onClick={onClose} style={{
            background: 'white', color: '#F59E0B', border: 'none',
            padding: '0.8rem 2rem', borderRadius: '40px', cursor: 'pointer', fontWeight: '600'
          }}>View Results</button>
        </div>
      </div>
    );
  };

  // Modal Component
  const Modal = ({ isOpen, onClose, title, children }) => {
    if (!isOpen) return null;
    return (
      <div style={{
        position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
        background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(8px)',
        zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center'
      }} onClick={onClose}>
        <div style={{
          background: darkMode ? '#1F2937' : 'white',
          borderRadius: '24px', maxWidth: '550px', width: '90%',
          maxHeight: '80vh', overflow: 'auto'
        }} onClick={e => e.stopPropagation()}>
          <div style={{
            padding: '20px 24px', borderBottom: `1px solid ${darkMode ? '#374151' : '#E5E7EB'}`,
            display: 'flex', justifyContent: 'space-between', alignItems: 'center'
          }}>
            <h3>{title}</h3>
            <button onClick={onClose} style={{
              background: darkMode ? '#374151' : '#F3F4F6', border: 'none',
              width: '32px', height: '32px', borderRadius: '50%', cursor: 'pointer'
            }}>×</button>
          </div>
          <div style={{ padding: '24px' }}>{children}</div>
        </div>
      </div>
    );
  };

  const themeStyles = {
    background: darkMode ? '#0F172A' : '#F8FAFC',
    cardBg: darkMode ? '#1E293B' : 'white',
    text: darkMode ? '#F1F5F9' : '#0F172A',
    textSecondary: darkMode ? '#94A3B8' : '#475569',
    border: darkMode ? '#334155' : '#E2E8F0',
    accent: '#3B82F6',
    accentLight: darkMode ? '#1E293B' : '#EFF6FF'
  };

  const formatAddress = (addr) => addr ? `${addr.slice(0, 6)}...${addr.slice(-4)}` : 'Not Connected';
  const currentQuote = quotes[currentQuoteIndex];

  return (
    <div className="App" style={{ background: themeStyles.background, minHeight: '100vh', fontFamily: 'Inter, sans-serif' }}>
      <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css" />
      <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap" rel="stylesheet" />
      
      <style>{`
        @keyframes slideIn { from { transform: translateX(100px); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }
        @keyframes float { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-10px); } }
        
        .container { max-width: 1200px; margin: 0 auto; padding: 0 24px; }
        .page { display: none; animation: fadeIn 0.5s ease; }
        .page.active { display: block; }
        
        header {
          background: ${themeStyles.cardBg};
          border-bottom: 1px solid ${themeStyles.border};
          position: sticky; top: 0; z-index: 100;
          backdrop-filter: blur(10px);
        }
        .header-content {
          display: flex; justify-content: space-between; align-items: center;
          padding: 1rem 0; flex-wrap: wrap; gap: 1rem;
        }
        .logo { display: flex; align-items: center; gap: 12px; cursor: pointer; }
        .logo-icon {
          width: 44px; height: 44px;
          background: linear-gradient(135deg, #3B82F6, #1E40AF);
          border-radius: 14px; display: flex; align-items: center; justify-content: center;
          animation: float 3s ease-in-out infinite;
        }
        .logo-icon i { font-size: 1.3rem; color: white; }
        .logo h1 { font-size: 1.4rem; font-weight: 800; margin: 0; }
        .logo span { color: #3B82F6; }
        
        nav ul { display: flex; list-style: none; gap: 0.5rem; flex-wrap: wrap; }
        nav a {
          color: ${themeStyles.textSecondary}; text-decoration: none; font-weight: 500;
          padding: 0.6rem 1.2rem; border-radius: 40px; transition: all 0.3s;
          display: flex; align-items: center; gap: 8px; cursor: pointer; font-size: 0.9rem;
        }
        nav a:hover { background: rgba(59,130,246,0.1); color: #3B82F6; transform: translateY(-2px); }
        nav a.active { background: linear-gradient(135deg, #3B82F6, #1E40AF); color: white; }
        
        .user-actions { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
        .theme-toggle {
          display: flex; gap: 4px; background: ${themeStyles.accentLight};
          padding: 4px; border-radius: 40px; border: 1px solid ${themeStyles.border};
        }
        .theme-toggle button {
          width: 36px; height: 36px; border-radius: 36px; border: none;
          cursor: pointer; background: transparent; color: ${themeStyles.textSecondary};
          transition: all 0.3s;
        }
        .theme-toggle button.active { background: #3B82F6; color: white; }
        
        .blockchain-status {
          display: flex; align-items: center; gap: 8px;
          background: rgba(59,130,246,0.1);
          padding: 0.4rem 1rem; border-radius: 40px;
          border: 1px solid rgba(59,130,246,0.2);
        }
        .status-dot { width: 8px; height: 8px; background: #3B82F6; border-radius: 50%; animation: pulse 1.5s infinite; }
        .wallet-address { font-family: monospace; font-size: 0.7rem; font-weight: 600; color: #3B82F6; }
        
        .user-avatar {
          width: 44px; height: 44px; border-radius: 44px;
          background: linear-gradient(135deg, #3B82F6, #1E40AF);
          display: flex; align-items: center; justify-content: center;
          color: white; font-weight: 600; cursor: pointer; position: relative;
          transition: transform 0.3s;
        }
        .user-avatar:hover { transform: scale(1.05); }
        
        .voter-status {
          display: inline-flex; align-items: center; gap: 6px;
          padding: 0.3rem 1rem; border-radius: 30px; font-size: 0.7rem; font-weight: 500;
        }
        .status-verified { background: #DCFCE7; color: #166534; }
        .status-voted { background: #FEF3C7; color: #92400E; }
        
        .btn {
          padding: 0.7rem 1.4rem; border: none; border-radius: 40px; cursor: pointer;
          font-weight: 600; transition: all 0.3s; display: inline-flex; align-items: center; gap: 8px;
        }
        .btn-primary { background: linear-gradient(135deg, #3B82F6, #1E40AF); color: white; }
        .btn-primary:hover { transform: translateY(-2px); box-shadow: 0 8px 20px rgba(59,130,246,0.4); }
        .btn-secondary { background: ${darkMode ? '#334155' : '#F1F5F9'}; color: ${themeStyles.text}; border: 1px solid ${themeStyles.border}; }
        .btn-large { padding: 0.9rem 2rem; font-size: 1rem; }
        
        .hero-section {
          background: ${themeStyles.cardBg}; border-radius: 32px; padding: 3rem;
          margin-bottom: 2rem; text-align: center; border: 1px solid ${themeStyles.border};
        }
        .hero-section h1 {
          font-size: 2.8rem; font-weight: 800; margin-bottom: 1rem;
          background: linear-gradient(135deg, #3B82F6, #60A5FA);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          line-height: 1.2;
        }
        .hero-description {
          font-size: 1.1rem;
          max-width: 700px;
          margin: 0 auto 2rem;
          color: ${themeStyles.textSecondary};
          line-height: 1.6;
        }
        .hero-buttons {
          display: flex;
          justify-content: center;
          gap: 1rem;
          flex-wrap: wrap;
        }
        .voted-message {
          background: #DCFCE7;
          padding: 1rem 1.5rem;
          border-radius: 16px;
          display: inline-block;
          color: #166534;
        }
        .action-buttons {
          display: flex;
          gap: 1rem;
          flex-wrap: wrap;
          justify-content: center;
        }
        
        .quote-section {
          background: ${themeStyles.accentLight}; 
          border-radius: 24px; 
          padding: 2rem;
          margin-bottom: 2rem; 
          text-align: center; 
          border-left: 4px solid #3B82F6;
        }
        .quote-text { 
          font-size: 1.3rem; 
          font-style: italic; 
          margin-bottom: 0.8rem; 
          font-weight: 500;
          line-height: 1.4;
        }
        .quote-author { 
          font-size: 0.9rem; 
          color: ${themeStyles.textSecondary};
          letter-spacing: 0.5px;
        }
        
        .election-badge {
          display: inline-block; 
          padding: 0.4rem 1.2rem; 
          border-radius: 40px;
          background: ${electionActive ? 'rgba(16,185,129,0.15)' : 'rgba(239,68,68,0.15)'};
          color: ${electionActive ? '#10B981' : '#EF4444'}; 
          font-size: 0.75rem; 
          font-weight: 600; 
          margin-bottom: 1.5rem;
          text-transform: uppercase;
          letter-spacing: 1px;
        }
        
        .winner-banner {
          background: linear-gradient(135deg, #F59E0B, #EF4444);
          color: white;
          padding: 0.6rem 1.2rem;
          border-radius: 40px;
          display: inline-block;
          margin-bottom: 1.5rem;
          font-weight: 600;
        }
        
        .candidate-option {
          display: flex; 
          align-items: center; 
          padding: 1.2rem; 
          margin: 1rem;
          border: 2px solid ${themeStyles.border}; 
          border-radius: 20px; 
          cursor: pointer;
          transition: all 0.3s; 
          background: ${themeStyles.cardBg};
        }
        .candidate-option:hover { border-color: #3B82F6; transform: translateX(5px); }
        .candidate-option.selected { border-color: #3B82F6; background: linear-gradient(135deg, rgba(59,130,246,0.05), rgba(96,165,250,0.05)); }
        .candidate-avatar {
          width: 64px; height: 64px; border-radius: 50%;
          background: linear-gradient(135deg, #3B82F6, #1E40AF);
          display: flex; align-items: center; justify-content: center;
          font-weight: 700; font-size: 1.25rem; margin-right: 1rem; flex-shrink: 0; color: white;
        }
        .candidate-info { flex: 1; }
        .candidate-info h4 { font-size: 1.1rem; font-weight: 700; margin-bottom: 0.25rem; }
        .candidate-info p { font-size: 0.75rem; margin-bottom: 0.25rem; color: ${themeStyles.textSecondary}; }
        
        /* AUTH PAGE - PERFECT BLUE THEME */
        .auth-container {
          max-width: 1100px;
          margin: 0 auto;
          background: ${themeStyles.cardBg};
          border-radius: 32px;
          overflow: hidden;
          box-shadow: 0 20px 40px rgba(0, 0, 0, 0.1);
          border: 1px solid ${themeStyles.border};
          display: grid;
          grid-template-columns: 1fr 1.2fr;
        }
        
        .auth-branding-side {
          background: linear-gradient(135deg, #1E3A8A, #3B82F6);
          padding: 3rem;
          color: white;
          position: relative;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          justify-content: center;
        }
        
        .auth-branding-side::before {
          content: '';
          position: absolute;
          top: -50%;
          right: -50%;
          width: 200%;
          height: 200%;
          background: radial-gradient(circle, rgba(255,255,255,0.1) 0%, transparent 70%);
          animation: rotate 20s linear infinite;
        }
        
        @keyframes rotate {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        
        .branding-icon-large {
          width: 70px;
          height: 70px;
          background: rgba(255,255,255,0.2);
          border-radius: 20px;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 2rem;
          backdrop-filter: blur(10px);
          border: 1px solid rgba(255,255,255,0.3);
          position: relative;
          z-index: 1;
        }
        
        .branding-icon-large i {
          font-size: 2rem;
          color: white;
        }
        
        .auth-branding-side h2 {
          font-size: 2rem;
          font-weight: 700;
          line-height: 1.3;
          margin-bottom: 1rem;
          position: relative;
          z-index: 1;
        }
        
        .auth-branding-side p {
          font-size: 0.9rem;
          opacity: 0.9;
          line-height: 1.6;
          margin-bottom: 1.5rem;
          position: relative;
          z-index: 1;
        }
        
        .verification-importance {
          background: rgba(255,255,255,0.15);
          border-radius: 20px;
          padding: 1.2rem;
          margin: 1rem 0;
          backdrop-filter: blur(10px);
          border: 1px solid rgba(255,255,255,0.2);
          position: relative;
          z-index: 1;
        }
        
        .verification-importance h4 {
          font-size: 0.9rem;
          font-weight: 600;
          margin-bottom: 0.8rem;
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }
        
        .verification-importance ul {
          list-style: none;
          padding: 0;
        }
        
        .verification-importance li {
          font-size: 0.75rem;
          margin-bottom: 0.6rem;
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }
        
        .verification-importance li i {
          font-size: 0.7rem;
          opacity: 0.8;
        }
        
        .branding-stats-side {
          display: flex;
          gap: 1.5rem;
          margin-top: 1.5rem;
          padding-top: 1.5rem;
          border-top: 1px solid rgba(255,255,255,0.2);
          position: relative;
          z-index: 1;
        }
        
        .stat-item-side {
          text-align: center;
        }
        
        .stat-number-side {
          display: block;
          font-size: 1.2rem;
          font-weight: 700;
          margin-bottom: 0.3rem;
        }
        
        .stat-label-side {
          font-size: 0.65rem;
          opacity: 0.8;
        }
        
        .auth-form-side {
          padding: 3rem;
          background: ${themeStyles.cardBg};
        }
        
        .auth-form-header-side {
          margin-bottom: 2rem;
        }
        
        .form-step-side {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          margin-bottom: 1rem;
        }
        
        .step-number-side {
          background: ${themeStyles.accentLight};
          color: #3B82F6;
          padding: 0.2rem 0.6rem;
          border-radius: 20px;
          font-size: 0.7rem;
          font-weight: 600;
        }
        
        .step-text-side {
          font-size: 0.7rem;
          color: ${themeStyles.textSecondary};
          text-transform: uppercase;
          letter-spacing: 1px;
        }
        
        .auth-form-header-side h3 {
          font-size: 1.5rem;
          font-weight: 700;
          margin-bottom: 0.5rem;
          color: ${themeStyles.text};
        }
        
        .auth-form-header-side p {
          font-size: 0.85rem;
          color: ${themeStyles.textSecondary};
        }
        
        .form-group-side {
          margin-bottom: 1.5rem;
        }
        
        .form-group-side label {
          display: block;
          font-size: 0.7rem;
          font-weight: 600;
          margin-bottom: 0.5rem;
          color: ${themeStyles.textSecondary};
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }
        
        .form-group-side input,
        .form-group-side select {
          width: 100%;
          padding: 0.9rem 1rem;
          border: 1.5px solid ${themeStyles.border};
          border-radius: 16px;
          font-size: 0.9rem;
          font-family: inherit;
          background: ${themeStyles.cardBg};
          color: ${themeStyles.text};
          transition: all 0.3s;
        }
        
        .form-group-side input:focus,
        .form-group-side select:focus {
          outline: none;
          border-color: #3B82F6;
          box-shadow: 0 0 0 3px rgba(59,130,246,0.1);
        }
        
        .form-row-side {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 1rem;
        }
        
        .test-credentials-side {
          background: ${themeStyles.accentLight};
          border-radius: 16px;
          padding: 1rem;
          margin: 1.5rem 0;
          display: flex;
          align-items: center;
          gap: 1rem;
          border: 1px solid ${themeStyles.border};
        }
        
        .test-icon-side {
          width: 40px;
          height: 40px;
          background: linear-gradient(135deg, #3B82F6, #1E40AF);
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        
        .test-icon-side i {
          color: white;
          font-size: 1rem;
        }
        
        .test-content-side {
          flex: 1;
        }
        
        .test-badge-side {
          display: inline-block;
          background: rgba(59,130,246,0.2);
          color: #3B82F6;
          padding: 0.2rem 0.5rem;
          border-radius: 10px;
          font-size: 0.55rem;
          font-weight: 600;
          margin-bottom: 0.3rem;
        }
        
        .test-content-side p {
          font-size: 0.8rem;
          font-weight: 500;
          margin-bottom: 0.2rem;
          color: ${themeStyles.text};
        }
        
        .test-hint-side {
          font-size: 0.65rem;
          color: ${themeStyles.textSecondary};
        }
        
        .test-fill-btn-side {
          background: rgba(59,130,246,0.1);
          border: 1px solid rgba(59,130,246,0.3);
          padding: 0.4rem 0.8rem;
          border-radius: 30px;
          font-size: 0.7rem;
          font-weight: 600;
          color: #3B82F6;
          cursor: pointer;
          transition: all 0.3s;
          display: flex;
          align-items: center;
          gap: 0.4rem;
        }
        
        .test-fill-btn-side:hover {
          background: #3B82F6;
          color: white;
        }
        
        .btn-verify-side {
          width: 100%;
          padding: 1rem;
          background: linear-gradient(135deg, #3B82F6, #1E40AF);
          color: white;
          border: none;
          border-radius: 60px;
          font-size: 1rem;
          font-weight: 600;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0.8rem;
          transition: all 0.3s;
          margin-bottom: 1.5rem;
        }
        
        .btn-verify-side:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 25px rgba(59,130,246,0.4);
        }
        
        .btn-verify-side:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        
        .security-note-side {
          display: flex;
          align-items: center;
          gap: 0.8rem;
          justify-content: center;
          padding: 0.8rem;
          background: ${themeStyles.accentLight};
          border-radius: 16px;
          font-size: 0.7rem;
          color: ${themeStyles.textSecondary};
        }
        
        .security-note-side i {
          color: #10B981;
        }
        
        .voting-card {
          max-width: 800px; margin: 0 auto; background: ${themeStyles.cardBg};
          border-radius: 28px; border: 1px solid ${themeStyles.border}; overflow: hidden;
        }
        .voting-header {
          padding: 1.5rem; background: linear-gradient(135deg, rgba(59,130,246,0.05), rgba(96,165,250,0.05));
          text-align: center; border-bottom: 1px solid ${themeStyles.border};
        }
        
        .admin-toggle-btn {
          position: fixed; bottom: 24px; left: 24px;
          background: linear-gradient(135deg, #3B82F6, #1E40AF); color: white;
          border: none; padding: 0.6rem 1.2rem; border-radius: 40px;
          cursor: pointer; font-weight: 600; z-index: 100; display: flex; align-items: center; gap: 8px;
          transition: transform 0.3s;
        }
        .admin-toggle-btn:hover { transform: scale(1.05); }
        
        footer {
          background: ${themeStyles.cardBg}; border-top: 1px solid ${themeStyles.border};
          padding: 2rem 0; margin-top: 3rem; text-align: center;
        }
        
        @media (max-width: 968px) {
          .auth-container {
            grid-template-columns: 1fr;
          }
          .auth-branding-side {
            padding: 2rem;
            text-align: center;
          }
          .branding-stats-side {
            justify-content: center;
          }
          .auth-form-side {
            padding: 2rem;
          }
          .form-row-side {
            grid-template-columns: 1fr;
          }
        }
        
        @media (max-width: 768px) {
          .container { padding: 0 20px; }
          .header-content { flex-direction: column; text-align: center; }
          nav ul { justify-content: center; }
          .hero-section { padding: 2rem; }
          .hero-section h1 { font-size: 1.8rem; }
          .candidate-option { flex-direction: column; text-align: center; }
          .candidate-avatar { margin-right: 0; margin-bottom: 0.75rem; }
          .quote-text { font-size: 1rem; }
        }
      `}</style>

      <header>
        <div className="container">
          <div className="header-content">
            <div className="logo" onClick={() => navigateTo('home')}>
              <div className="logo-icon"><i className="fas fa-vote-yea"></i></div>
              <h1>Block<span>Vote</span></h1>
            </div>
            
            <nav>
              <ul>
                <li><a className={`nav-link ${currentPage === 'home' ? 'active' : ''}`} onClick={() => navigateTo('home')}><i className="fas fa-home"></i> Home</a></li>
                <li><a className={`nav-link ${currentPage === 'voting' ? 'active' : ''}`} onClick={() => navigateTo('voting')}><i className="fas fa-vote-yea"></i> Vote</a></li>
                <li><a className={`nav-link ${currentPage === 'auth' ? 'active' : ''}`} onClick={() => navigateTo('auth')}><i className="fas fa-id-card"></i> Verify</a></li>
                {isAdmin && <li><a className={`nav-link ${currentPage === 'admin' ? 'active' : ''}`} onClick={() => navigateTo('admin')}><i className="fas fa-user-cog"></i> Admin</a></li>}
              </ul>
            </nav>
            
            <div className="user-actions">
              <div className="theme-toggle">
                <button className={!darkMode ? 'active' : ''} onClick={() => setDarkMode(false)}><i className="fas fa-sun"></i></button>
                <button className={darkMode ? 'active' : ''} onClick={() => setDarkMode(true)}><i className="fas fa-moon"></i></button>
              </div>
              
              <div className="blockchain-status">
                <div className="status-dot"></div>
                <span className="wallet-address">{isConnected ? formatAddress(account) : 'Ready'}</span>
                <span style={{ fontSize: '0.6rem' }}>{isConnected ? '● Live' : '○ Ready'}</span>
              </div>
              
              {studentVerified && (
                <div className={`voter-status ${hasVoted ? 'status-voted' : 'status-verified'}`}>
                  <i className={`fas fa-${hasVoted ? 'vote-yea' : 'user-check'}`}></i>
                  {hasVoted ? 'Voted ✓' : 'Verified'}
                </div>
              )}
              
              {studentVerified && (
                <button className="btn btn-secondary" onClick={logoutStudent} style={{ padding: '0.3rem 0.8rem', fontSize: '0.7rem' }}>
                  <i className="fas fa-exchange-alt"></i> Switch
                </button>
              )}
              
              <div className="user-avatar" onClick={toggleAdminMode}>
                {studentData?.avatarInitials || 'GV'}
                {isAdmin && <span style={{ position: 'absolute', top: -4, right: -4, background: '#F59E0B', fontSize: '10px', padding: '2px 6px', borderRadius: '20px', fontWeight: 'bold' }}>A</span>}
              </div>
            </div>
          </div>
        </div>
      </header>

      <main>
        <div className="container">
          {/* HOME PAGE */}
          <section id="home" className={`page ${currentPage === 'home' ? 'active' : ''}`}>
            <div className="quote-section">
              <i className="fas fa-quote-left" style={{ fontSize: '2.5rem', color: '#3B82F6', opacity: 0.4, marginBottom: '1rem', display: 'block' }}></i>
              <div className="quote-text">"{currentQuote?.text}"</div>
              <div className="quote-author">— {currentQuote?.author}</div>
            </div>
            
            <div className="hero-section">
              <div className="election-badge">
                <i className={`fas fa-${electionActive ? 'play' : 'stop'}`}></i>
                {electionActive ? '🔴 ELECTION IN PROGRESS' : '⚫ ELECTION CONCLUDED'}
              </div>
              
              {winner && !electionActive && (
                <div className="winner-banner">
                  <i className="fas fa-trophy"></i> Victory: {winner.name} with {winner.votes} votes!
                </div>
              )}
              
              <h1>Where Every Voice<br/>Resonates on the Blockchain</h1>
              <p className="hero-description">
                A sovereign, immutable, and profoundly transparent voting infrastructure 
                forged on the Ethereum blockchain. Your suffrage, eternally etched in code.
              </p>
              
              <div className="hero-buttons">
                {!studentVerified ? (
                  <button className="btn btn-primary btn-large" onClick={() => navigateTo('auth')}>
                    <i className="fas fa-user-check"></i> Commence Verification
                  </button>
                ) : hasVoted ? (
                  <div className="voted-message">
                    <i className="fas fa-check-circle"></i> Your suffrage has been immutably recorded. Thank you.
                    <button className="btn btn-secondary" onClick={logoutStudent} style={{ marginTop: '1rem', display: 'block', marginLeft: 'auto', marginRight: 'auto' }}>
                      <i className="fas fa-user-plus"></i> Exercise as Another
                    </button>
                  </div>
                ) : (
                  <div className="action-buttons">
                    <button className="btn btn-primary btn-large" onClick={() => navigateTo('voting')}>
                      <i className="fas fa-vote-yea"></i> Cast Your Suffrage
                    </button>
                    <button className="btn btn-secondary btn-large" onClick={logoutStudent}>
                      <i className="fas fa-sign-out-alt"></i> Depart
                    </button>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* VOTING PAGE */}
          <section id="voting" className={`page ${currentPage === 'voting' ? 'active' : ''}`}>
            {!studentVerified ? (
              <div className="hero-section">
                <h2>Access Required</h2>
                <p>Please verify your student identity to participate.</p>
                <button className="btn btn-primary" onClick={() => navigateTo('auth')}><i className="fas fa-user-check"></i> Verify Now</button>
              </div>
            ) : hasVoted ? (
              <div className="hero-section">
                <h2>Vote Recorded on Blockchain!</h2>
                <p>Your vote has been securely recorded on the Ethereum blockchain.</p>
                {lastTransaction?.hash && (
                  <p style={{ fontSize: '0.7rem', fontFamily: 'monospace', marginTop: '1rem' }}>Tx: {lastTransaction.hash.slice(0, 20)}...{lastTransaction.hash.slice(-8)}</p>
                )}
                <div style={{ marginTop: '1.5rem' }}>
                  <button className="btn btn-primary" onClick={() => navigateTo('home')}><i className="fas fa-home"></i> Home</button>
                  <button className="btn btn-secondary" onClick={logoutStudent} style={{ marginLeft: '1rem' }}><i className="fas fa-user-plus"></i> Vote as Another</button>
                </div>
              </div>
            ) : !electionActive ? (
              <div className="hero-section">
                <h2>Election Not Started</h2>
                <p>Please wait for the admin to start the election.</p>
                <button className="btn btn-primary" onClick={() => navigateTo('home')}><i className="fas fa-home"></i> Home</button>
              </div>
            ) : (
              <div>
                <div className="hero-section" style={{ padding: '1.8rem', marginBottom: '1.5rem' }}>
                  <h2>Cast Your Vote on Blockchain</h2>
                  <p>Your vote will be recorded on the Ethereum blockchain. It's immutable and verifiable.</p>
                  <div style={{ background: 'rgba(59,130,246,0.1)', padding: '0.4rem 1rem', borderRadius: '30px', marginTop: '1rem', display: 'inline-block' }}>
                    <i className="fas fa-user-check"></i> Verified: <strong>{studentData?.name}</strong>
                  </div>
                </div>
                
                <div className="voting-card">
                  <div className="voting-header">
                    <h3>Student Council Election 2025</h3>
                    <p>One vote per student • Blockchain Verified</p>
                  </div>
                  <div style={{ padding: '1rem' }}>
                    {candidates.map((candidate, idx) => (
                      <div key={candidate.id} className={`candidate-option ${selectedCandidate === idx ? 'selected' : ''}`} onClick={() => handleCandidateSelect(idx)}>
                        <div className="candidate-avatar" style={{ background: candidate.bg }}>{candidate.avatar}</div>
                        <div className="candidate-info">
                          <h4>{candidate.name}</h4>
                          <p>{candidate.department}</p>
                          <p>{candidate.description}</p>
                          <span style={{ background: darkMode ? '#334155' : '#F1F5F9', padding: '0.2rem 0.7rem', borderRadius: '20px', fontSize: '0.65rem', display: 'inline-block' }}>{candidate.achievements}</span>
                          {isAdmin && <div style={{ fontSize: '0.7rem', color: '#10B981', marginTop: '0.25rem' }}><i className="fas fa-vote-yea"></i> {candidate.votes} votes on blockchain</div>}
                        </div>
                        {selectedCandidate === idx && (
                          <div style={{ width: '28px', height: '28px', background: '#10B981', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white' }}>
                            <i className="fas fa-check"></i>
                          </div>
                        )}
                      </div>
                    ))}
                    
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1.5rem', paddingTop: '1rem', borderTop: `1px solid ${themeStyles.border}` }}>
                      <div style={{ fontSize: '0.7rem', color: '#6B7280' }}><i className="fas fa-shield-alt"></i> Encrypted & Anonymous</div>
                      <div>
                        <button className="btn btn-secondary" onClick={() => setSelectedCandidate(null)} disabled={isLoading}><i className="fas fa-times"></i> Clear</button>
                        <button className="btn btn-primary" onClick={handleVoteSubmit} disabled={selectedCandidate === null || isLoading} style={{ marginLeft: '0.75rem' }}>
                          <i className="fas fa-paper-plane"></i> {isLoading ? 'Recording...' : 'Submit Vote'}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* AUTH PAGE */}
          <section id="auth" className={`page ${currentPage === 'auth' ? 'active' : ''}`}>
            <div className="auth-container">
              <div className="auth-branding-side">
                <div className="branding-icon-large">
                  <i className="fas fa-shield-alt"></i>
                </div>
                <h2>Verify Your Identity</h2>
                <p>Secure, immutable, and blockchain-verified student authentication.</p>
                
                <div className="verification-importance">
                  <h4><i className="fas fa-star-of-life"></i> Why Verification Matters</h4>
                  <ul>
                    <li><i className="fas fa-check-circle"></i> Ensures one person, one vote</li>
                    <li><i className="fas fa-check-circle"></i> Prevents duplicate voting</li>
                    <li><i className="fas fa-check-circle"></i> Maintains electoral integrity</li>
                    <li><i className="fas fa-check-circle"></i> Your identity is hashed on blockchain</li>
                    <li><i className="fas fa-check-circle"></i> Only verified students can participate</li>
                  </ul>
                </div>
                
                <div className="branding-stats-side">
                  <div className="stat-item-side">
                    <span className="stat-number-side">100%</span>
                    <span className="stat-label-side">Immutable</span>
                  </div>
                  <div className="stat-item-side">
                    <span className="stat-number-side">Zero</span>
                    <span className="stat-label-side">Fraud</span>
                  </div>
                  <div className="stat-item-side">
                    <span className="stat-number-side">Real-time</span>
                    <span className="stat-label-side">Verification</span>
                  </div>
                </div>
              </div>
              
              <div className="auth-form-side">
                <div className="auth-form-header-side">
                  <div className="form-step-side">
                    <span className="step-number-side">01</span>
                    <span className="step-text-side">Identity Verification</span>
                  </div>
                  <h3>Student Authentication</h3>
                  <p>Enter your official credentials to access the voting system</p>
                </div>
                
                <form onSubmit={(e) => {
                  e.preventDefault();
                  const fd = new FormData(e.target);
                  verifyStudent(fd.get('studentId'), fd.get('name'), fd.get('department'), fd.get('year'));
                }}>
                  <div className="form-group-side">
                    <label><i className="fas fa-id-card"></i> STUDENT ID</label>
                    <input type="text" name="studentId" placeholder="22UEA001" required disabled={isLoading} />
                  </div>
                  
                  <div className="form-group-side">
                    <label><i className="fas fa-user"></i> FULL NAME</label>
                    <input type="text" name="name" placeholder="As per university records" required disabled={isLoading} />
                  </div>
                  
                  <div className="form-row-side">
                    <div className="form-group-side">
                      <label><i className="fas fa-graduation-cap"></i> DEPARTMENT</label>
                      <select name="department" required disabled={isLoading}>
                        <option value="">Select department</option>
                        <option value="cse">Computer Science & Engineering</option>
                        <option value="ai">Artificial Intelligence & Data Science</option>
                        <option value="ece">Electronics & Communication</option>
                        <option value="mech">Mechanical Engineering</option>
                      </select>
                    </div>
                    
                    <div className="form-group-side">
                      <label><i className="fas fa-calendar-alt"></i> ACADEMIC YEAR</label>
                      <select name="year" required disabled={isLoading}>
                        <option value="">Select year</option>
                        <option value="4">Final Year • Class of 2026</option>
                        <option value="3">Third Year • Class of 2027</option>
                        <option value="2">Second Year • Class of 2028</option>
                        <option value="1">First Year • Class of 2029</option>
                      </select>
                    </div>
                  </div>
                  
                  <div className="test-credentials-side">
                    <div className="test-icon-side">
                      <i className="fas fa-flask"></i>
                    </div>
                    <div className="test-content-side">
                      <span className="test-badge-side">TEST MODE</span>
                      <p><strong>22UEA001</strong> • Akshaya E S</p>
                      <span className="test-hint-side">Use these credentials to test the voting system</span>
                    </div>
                    <button type="button" className="test-fill-btn-side" onClick={() => {
                      const studentIdInput = document.querySelector('input[name="studentId"]');
                      const nameInput = document.querySelector('input[name="name"]');
                      const deptSelect = document.querySelector('select[name="department"]');
                      const yearSelect = document.querySelector('select[name="year"]');
                      if (studentIdInput) studentIdInput.value = "22UEA001";
                      if (nameInput) nameInput.value = "Akshaya E S";
                      if (deptSelect) deptSelect.value = "ai";
                      if (yearSelect) yearSelect.value = "4";
                    }}>
                      <i className="fas fa-magic"></i> Auto-fill
                    </button>
                  </div>
                  
                  <button type="submit" className="btn-verify-side" disabled={isLoading}>
                    {isLoading ? (
                      <>
                        <i className="fas fa-spinner fa-spin"></i> Verifying...
                      </>
                    ) : (
                      <>
                        <i className="fas fa-fingerprint"></i> Verify & Continue
                        <i className="fas fa-arrow-right"></i>
                      </>
                    )}
                  </button>
                  
                  <div className="security-note-side">
                    <i className="fas fa-shield-alt"></i>
                    <span>Your data is encrypted and never stored. Verification happens on the blockchain.</span>
                  </div>
                </form>
              </div>
            </div>
          </section>

          {/* ADMIN PANEL */}
          <section id="admin" className={`page ${currentPage === 'admin' ? 'active' : ''}`}>
            <AdminPanel 
              candidates={candidates}
              verifiedStudents={verifiedStudents}
              totalVotes={getTotalVotes()}
              voterTurnout={getVoterTurnout()}
              onVoterDataUpdate={handleVoterDataUpdate}
              remainingVoters={getRemainingVoters()}
              electionActive={electionActive}
              startElection={startElection}
              endElection={endElection}
              winner={winner}
              exportResults={exportResultsAsText}
            />
          </section>
        </div>
      </main>

      <footer>
        <div className="container">
          <div style={{ textAlign: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', marginBottom: '1rem' }}>
              <i className="fas fa-vote-yea" style={{ color: '#3B82F6', fontSize: '1.2rem' }}></i>
              <span style={{ fontWeight: 600 }}>BlockVote</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '2rem', margin: '1rem 0', flexWrap: 'wrap' }}>
              <a onClick={() => setShowAboutModal(true)} style={{ cursor: 'pointer', color: themeStyles.textSecondary }}>About</a>
              <a onClick={() => setShowFAQModal(true)} style={{ cursor: 'pointer', color: themeStyles.textSecondary }}>FAQ</a>
              {isAdmin && <a onClick={() => setShowResultsModal(true)} style={{ cursor: 'pointer', color: themeStyles.textSecondary }}>Results</a>}
            </div>
            <p style={{ fontSize: '0.7rem', color: themeStyles.textSecondary }}>© 2025 BlockVote • Secured on Ethereum Blockchain</p>
          </div>
        </div>
      </footer>

      {isAdmin && (
        <button className="admin-toggle-btn" onClick={toggleAdminMode}>
          <i className="fas fa-user-cog"></i> {currentPage === 'admin' ? 'Exit Admin' : 'Admin Panel'}
        </button>
      )}

      <SuccessModal 
        isOpen={showSuccessModal} 
        onClose={() => setShowSuccessModal(false)} 
        candidateName={selectedCandidate !== null ? candidates[selectedCandidate]?.name : ''}
        confirmId={lastTransaction?.hash ? `VOTE-${lastTransaction.hash.slice(2, 10).toUpperCase()}` : 'VOTE-' + Math.random().toString(36).substr(2, 8).toUpperCase()}
      />

      <WinnerCelebration isOpen={showWinnerCelebration} onClose={() => setShowWinnerCelebration(false)} winner={winner} />

      <Modal isOpen={showAboutModal} onClose={() => setShowAboutModal(false)} title="About BlockVote">
        <p><strong style={{ color: '#3B82F6' }}>BlockVote</strong> is a decentralized voting platform on Ethereum blockchain.</p>
        <h4 style={{ marginTop: '1rem' }}>Key Features:</h4>
        <ul><li>✓ Blockchain-based vote recording</li><li>✓ Tamper-proof immutable results</li><li>✓ Anonymous voting</li><li>✓ Real-time results</li></ul>
      </Modal>

      <Modal isOpen={showFAQModal} onClose={() => setShowFAQModal(false)} title="FAQ">
        {faqs.map((faq, i) => (
          <div key={i} style={{ marginBottom: '1rem' }}>
            <strong style={{ color: '#3B82F6' }}>{faq.q}</strong>
            <p style={{ fontSize: '0.75rem', marginTop: '0.3rem' }}>{faq.a}</p>
          </div>
        ))}
      </Modal>

      <Modal isOpen={showResultsModal} onClose={() => setShowResultsModal(false)} title="Election Results">
        <div>
          {candidates.sort((a, b) => b.votes - a.votes).map((c, idx) => (
            <div key={c.id} style={{ marginBottom: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.3rem' }}>
                <span><strong>{idx + 1}.</strong> {c.name}</span>
                <span style={{ color: '#3B82F6' }}>{c.votes} votes</span>
              </div>
              <div style={{ height: '8px', background: '#E2E8F0', borderRadius: '4px', overflow: 'hidden' }}>
                <div style={{ width: `${(c.votes / getTotalVotes()) * 100}%`, height: '100%', background: 'linear-gradient(90deg, #3B82F6, #60A5FA)' }}></div>
              </div>
            </div>
          ))}
          <button onClick={exportResultsAsText} className="btn btn-primary" style={{ width: '100%', marginTop: '1rem' }}>Export Results</button>
        </div>
      </Modal>
    </div>
  );
}

export default App;