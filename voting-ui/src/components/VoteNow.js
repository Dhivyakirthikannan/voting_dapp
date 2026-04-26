import React, { useState, useEffect } from 'react';
import { getContract, getGanacheAccount, initWeb3 } from '../utils/contract';

const VoteNow = () => {
  const [candidates, setCandidates] = useState([
    { id: 1, name: 'Alice', votes: 0 },
    { id: 2, name: 'Bob', votes: 0 },
    { id: 3, name: 'Charlie', votes: 0 }
  ]);
  const [selectedCandidate, setSelectedCandidate] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [account, setAccount] = useState('');
  const [votingActive, setVotingActive] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [hasVoted, setHasVoted] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [showResults, setShowResults] = useState(false);

  useEffect(() => {
    initialize();
  }, []);

  const initialize = async () => {
    try {
      setLoading(true);
      setError('');
      
      // Initialize Web3
      await initWeb3();
      
      // Get account
      const acc = await getGanacheAccount();
      setAccount(acc);
      console.log("Connected account:", acc);
      
      // Get contract
      const contract = getContract();
      
      // Check if user is admin
      const adminAddress = await contract.methods.admin().call();
      setIsAdmin(adminAddress.toLowerCase() === acc.toLowerCase());
      
      // Check voting status
      await refreshStatus();
      
      // Check if user already voted
      try {
        const voted = await contract.methods.hasVoted(acc).call();
        setHasVoted(voted);
        if (voted) {
          setSuccess('✅ You have already voted in this election');
        }
      } catch (err) {
        console.log("Could not check voting status:", err);
      }
      
    } catch (err) {
      console.error("Initialization failed:", err);
      setError('Failed to connect: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const refreshStatus = async () => {
    try {
      const contract = getContract();
      const status = await contract.methods.getVotingStatus().call();
      const active = status.active;
      const remaining = parseInt(status.timeRemaining);
      
      console.log("Voting status:", { active, remaining });
      setVotingActive(active);
      setTimeRemaining(remaining);
      
      // Show results if voting is not active
      if (!active) {
        setShowResults(true);
        await loadResults();
      } else {
        setShowResults(false);
      }
      
    } catch (err) {
      console.error("Refresh status failed:", err);
    }
  };

  const loadResults = async () => {
    try {
      const contract = getContract();
      const votes1 = await contract.methods.getVotes(1).call();
      const votes2 = await contract.methods.getVotes(2).call();
      const votes3 = await contract.methods.getVotes(3).call();
      
      setCandidates([
        { id: 1, name: 'Alice', votes: parseInt(votes1) },
        { id: 2, name: 'Bob', votes: parseInt(votes2) },
        { id: 3, name: 'Charlie', votes: parseInt(votes3) }
      ]);
      
      console.log("Results loaded:", { votes1, votes2, votes3 });
    } catch (err) {
      console.error("Load results failed:", err);
    }
  };

  const startVoting = async () => {
    if (!isAdmin) {
      setError('Only admin can start voting');
      return;
    }
    
    try {
      setLoading(true);
      setError('');
      setSuccess('Starting voting...');
      
      const contract = getContract();
      const duration = 5; // 5 minutes
      
      console.log("Starting voting for 5 minutes...");
      
      const tx = await contract.methods.startVoting(duration).send({
        from: account,
        gas: 500000
      });
      
      console.log("Transaction:", tx.transactionHash);
      setSuccess(`✅ Voting started for ${duration} minutes!`);
      setVotingActive(true);
      setShowResults(false);
      
      // Refresh status
      setTimeout(() => refreshStatus(), 2000);
      
    } catch (err) {
      console.error("Start voting failed:", err);
      setError('Failed to start voting: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const endVoting = async () => {
    if (!isAdmin) {
      setError('Only admin can end voting');
      return;
    }
    
    try {
      setLoading(true);
      setError('');
      setSuccess('Ending voting...');
      
      const contract = getContract();
      
      const tx = await contract.methods.endVoting().send({
        from: account,
        gas: 500000
      });
      
      console.log("Transaction:", tx.transactionHash);
      setSuccess('✅ Voting ended!');
      setVotingActive(false);
      setShowResults(true);
      
      // Load final results
      await loadResults();
      
    } catch (err) {
      console.error("End voting failed:", err);
      setError('Failed to end voting: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleVote = async () => {
    if (!selectedCandidate) {
      setError('Please select a candidate');
      return;
    }
    
    if (!votingActive) {
      setError('❌ Voting is not active! Please wait for admin to start voting.');
      return;
    }
    
    if (hasVoted) {
      setError('❌ You have already voted!');
      return;
    }
    
    try {
      setLoading(true);
      setError('');
      setSuccess('Submitting your vote...');
      
      const contract = getContract();
      const candidateId = parseInt(selectedCandidate);
      
      console.log(`Voting for candidate ${candidateId}...`);
      
      const tx = await contract.methods.voteForCandidate(candidateId).send({
        from: account,
        gas: 500000
      });
      
      console.log("Vote transaction:", tx.transactionHash);
      setSuccess('✅ Vote submitted successfully!');
      setHasVoted(true);
      setSelectedCandidate('');
      
      // Refresh results
      await loadResults();
      
    } catch (err) {
      console.error("Vote failed:", err);
      if (err.message.includes('Voting is not active')) {
        setError('❌ Voting is not active! Please wait for admin to start voting.');
      } else if (err.message.includes('already voted')) {
        setError('❌ You have already voted!');
      } else {
        setError('❌ Vote failed: ' + err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (seconds) => {
    if (seconds <= 0) return "00:00";
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  };

  if (loading && !account) {
    return (
      <div style={{ padding: '40px', textAlign: 'center' }}>
        <h2>Loading Voting System...</h2>
        <p>Connecting to blockchain...</p>
      </div>
    );
  }

  return (
    <div style={{ padding: '20px', maxWidth: '600px', margin: '0 auto' }}>
      <h2>🗳️ Blockchain Voting System</h2>
      <p><strong>Your Account:</strong> {account.slice(0, 10)}...{account.slice(-8)}</p>
      
      {isAdmin && (
        <div style={{ 
          background: '#e8f4fd', 
          padding: '15px', 
          borderRadius: '8px', 
          marginBottom: '20px',
          border: '1px solid #b8daff'
        }}>
          <h3 style={{ marginTop: 0, color: '#004085' }}>👑 Admin Controls</h3>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            <button 
              onClick={startVoting} 
              disabled={loading || votingActive}
              style={{ 
                padding: '10px 20px',
                backgroundColor: votingActive ? '#6c757d' : '#28a745',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: votingActive ? 'not-allowed' : 'pointer'
              }}
            >
              {loading ? 'Processing...' : (votingActive ? 'Voting Active' : 'Start Voting (5 min)')}
            </button>
            <button 
              onClick={endVoting} 
              disabled={loading || !votingActive}
              style={{ 
                padding: '10px 20px',
                backgroundColor: !votingActive ? '#6c757d' : '#dc3545',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: !votingActive ? 'not-allowed' : 'pointer'
              }}
            >
              {loading ? 'Processing...' : 'End Voting'}
            </button>
            <button 
              onClick={refreshStatus}
              disabled={loading}
              style={{ 
                padding: '10px 20px',
                backgroundColor: '#007bff',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer'
              }}
            >
              Refresh
            </button>
          </div>
        </div>
      )}
      
      {error && (
        <div style={{ 
          padding: '10px', 
          margin: '10px 0',
          background: '#f8d7da',
          color: '#721c24',
          borderRadius: '4px',
          border: '1px solid #f5c6cb'
        }}>
          {error}
        </div>
      )}
      
      {success && (
        <div style={{ 
          padding: '10px', 
          margin: '10px 0',
          background: '#d4edda',
          color: '#155724',
          borderRadius: '4px',
          border: '1px solid #c3e6cb'
        }}>
          {success}
        </div>
      )}
      
      <div style={{ 
        background: votingActive ? '#d4edda' : '#fff3cd', 
        padding: '15px', 
        borderRadius: '8px',
        marginBottom: '20px',
        border: `1px solid ${votingActive ? '#c3e6cb' : '#ffeeba'}`
      }}>
        <h3 style={{ marginTop: 0 }}>
          {votingActive ? '⏳ Voting is ACTIVE' : (showResults ? '🏆 Results Available' : '📋 Voting is INACTIVE')}
        </h3>
        {votingActive && (
          <p><strong>Time remaining:</strong> {formatTime(timeRemaining)}</p>
        )}
        {!votingActive && !showResults && (
          <p>Please wait for admin to start the voting session.</p>
        )}
        {hasVoted && (
          <p style={{ color: '#28a745', fontWeight: 'bold' }}>✓ You have already cast your vote</p>
        )}
      </div>
      
      {votingActive && !hasVoted && (
        <div style={{ marginBottom: '20px' }}>
          <h3>Cast Your Vote</h3>
          <select
            value={selectedCandidate}
            onChange={(e) => setSelectedCandidate(e.target.value)}
            disabled={loading}
            style={{ 
              width: '100%', 
              padding: '10px', 
              marginBottom: '10px',
              borderRadius: '4px',
              border: '1px solid #ddd'
            }}
          >
            <option value="">Select a candidate</option>
            {candidates.map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <button 
            onClick={handleVote} 
            disabled={loading || !selectedCandidate || hasVoted}
            style={{ 
              width: '100%', 
              padding: '12px', 
              backgroundColor: loading || !selectedCandidate ? '#6c757d' : '#28a745',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: loading || !selectedCandidate ? 'not-allowed' : 'pointer',
              fontSize: '16px',
              fontWeight: 'bold'
            }}
          >
            {loading ? 'Submitting...' : 'Submit Vote'}
          </button>
        </div>
      )}
      
      {showResults && (
        <div>
          <h3>📊 Election Results</h3>
          {candidates.map(candidate => (
            <div key={candidate.id} style={{ 
              padding: '12px', 
              margin: '8px 0', 
              background: '#f8f9fa', 
              borderRadius: '4px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              border: '1px solid #e9ecef'
            }}>
              <span><strong>{candidate.name}</strong></span>
              <span style={{ 
                background: '#007bff', 
                color: 'white', 
                padding: '4px 12px',
                borderRadius: '20px',
                fontWeight: 'bold'
              }}>
                {candidate.votes} votes
              </span>
            </div>
          ))}
          
          <button 
            onClick={loadResults}
            style={{ 
              marginTop: '15px',
              padding: '10px 20px',
              backgroundColor: '#007bff',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer'
            }}
          >
            🔄 Refresh Results
          </button>
        </div>
      )}
      
      {!showResults && !votingActive && !hasVoted && (
        <div>
          <h3>Candidates</h3>
          <p><em>Voting is not active. Results will appear after voting ends.</em></p>
          {candidates.map(candidate => (
            <div key={candidate.id} style={{ 
              padding: '10px', 
              margin: '5px 0', 
              background: '#f8f9fa', 
              borderRadius: '4px'
            }}>
              {candidate.name}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default VoteNow;