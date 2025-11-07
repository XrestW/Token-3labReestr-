'use client';

import React, { useEffect, useState } from 'react';
import Web3 from 'web3';

declare global {
  interface Window {
    ethereum?: any;
  }
}

const SEPOLIA_CHAIN_ID_HEX = '0xaa36a7';
const SEPOLIA_RPC = 'https://ethereum-sepolia-rpc.publicnode.com';
const EXPLORER_TX = (h: string) => `https://sepolia.etherscan.io/tx/${h}`;

// ⚠️ ИЗМЕНИТЕ НА АДРЕС ВАШЕГО КОНТРАКТА
const TOKEN_CONTRACT_ADDRESS = '0x5410731cCd2EcD25e251367feD4508f7965AdaC5';

const TOKEN_ABI = [
  {
    inputs: [
      { internalType: 'string', name: '_name', type: 'string' },
      { internalType: 'string', name: '_symbol', type: 'string' },
      { internalType: 'uint256', name: '_totalSupply', type: 'uint256' },
    ],
    stateMutability: 'nonpayable',
    type: 'constructor',
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, internalType: 'address', name: 'from', type: 'address' },
      { indexed: true, internalType: 'address', name: 'to', type: 'address' },
      { indexed: false, internalType: 'uint256', name: 'value', type: 'uint256' },
    ],
    name: 'Transfer',
    type: 'event',
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, internalType: 'address', name: 'owner', type: 'address' },
      { indexed: true, internalType: 'address', name: 'spender', type: 'address' },
      { indexed: false, internalType: 'uint256', name: 'value', type: 'uint256' },
    ],
    name: 'Approval',
    type: 'event',
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, internalType: 'address', name: 'previousOwner', type: 'address' },
      { indexed: true, internalType: 'address', name: 'newOwner', type: 'address' },
    ],
    name: 'OwnershipTransferred',
    type: 'event',
  },
  {
    inputs: [{ internalType: 'address', name: 'account', type: 'address' }],
    name: 'balanceOf',
    outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      { internalType: 'address', name: 'to', type: 'address' },
      { internalType: 'uint256', name: 'amount', type: 'uint256' },
    ],
    name: 'transfer',
    outputs: [{ internalType: 'bool', name: '', type: 'bool' }],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [
      { internalType: 'address', name: '_owner', type: 'address' },
      { internalType: 'address', name: '_spender', type: 'address' },
    ],
    name: 'allowance',
    outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      { internalType: 'address', name: 'spender', type: 'address' },
      { internalType: 'uint256', name: 'amount', type: 'uint256' },
    ],
    name: 'approve',
    outputs: [{ internalType: 'bool', name: '', type: 'bool' }],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [
      { internalType: 'address', name: 'from', type: 'address' },
      { internalType: 'address', name: 'to', type: 'address' },
      { internalType: 'uint256', name: 'amount', type: 'uint256' },
    ],
    name: 'transferFrom',
    outputs: [{ internalType: 'bool', name: '', type: 'bool' }],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [
      { internalType: 'address', name: '_account', type: 'address' },
      { internalType: 'uint256', name: 'amount', type: 'uint256' },
    ],
    name: 'mint',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [],
    name: 'name',
    outputs: [{ internalType: 'string', name: '', type: 'string' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [],
    name: 'symbol',
    outputs: [{ internalType: 'string', name: '', type: 'string' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [],
    name: 'decimals',
    outputs: [{ internalType: 'uint8', name: '', type: 'uint8' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [],
    name: 'totalSupply',
    outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [],
    name: 'owner',
    outputs: [{ internalType: 'address', name: '', type: 'address' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [{ internalType: 'address', name: '_newOwner', type: 'address' }],
    name: 'transferOwnership',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
] as const;

export default function TokenApp() {
  const [account, setAccount] = useState('');
  const [web3, setWeb3] = useState<any>(null);
  const [contract, setContract] = useState<any>(null);

  // Информация о токене
  const [tokenName, setTokenName] = useState('');
  const [tokenSymbol, setTokenSymbol] = useState('');
  const [decimals, setDecimals] = useState(18);
  const [totalSupply, setTotalSupply] = useState('0');
  const [balance, setBalance] = useState('0');
  const [owner, setOwner] = useState('');
  const [isOwner, setIsOwner] = useState(false);

  // Формы
  const [transferTo, setTransferTo] = useState('');
  const [transferAmount, setTransferAmount] = useState('');
  const [mintTo, setMintTo] = useState('');
  const [mintAmount, setMintAmount] = useState('');

  // Состояние
  const [loadingBalance, setLoadingBalance] = useState(false);
  const [loadingTransfer, setLoadingTransfer] = useState(false);
  const [loadingMint, setLoadingMint] = useState(false);
  const [msg, setMsg] = useState('');

  const short = (a: string) => (a ? a.slice(0, 6) + '…' + a.slice(-4) : '');

  // Инициализация Web3
  useEffect(() => {
    const w3 = new Web3(new Web3.providers.HttpProvider(SEPOLIA_RPC));
    setWeb3(w3);

    (async () => {
      try {
        const c = new w3.eth.Contract(TOKEN_ABI as any, TOKEN_CONTRACT_ADDRESS);
        setContract(c);

        // Получаем метаданные контракта
        const name = await c.methods.name().call();
        const symbol = await c.methods.symbol().call();
        const decimalsValue = await c.methods.decimals().call();
        const totalSupplyValue = await c.methods.totalSupply().call();

        setTokenName(name);
        setTokenSymbol(symbol);
        setDecimals(Number(decimalsValue));
        setTotalSupply(totalSupplyValue);

        console.log(`✅ Контракт инициализирован: ${name} (${symbol})`);
      } catch (e: any) {
        setMsg(`❌ Ошибка инициализации контракта: ${e?.message}`);
        console.error(e);
      }
    })();
  }, []);

  // Подключение кошелька
  const handleConnect = async () => {
    setMsg('');
    if (typeof window === 'undefined' || !window.ethereum) {
      setMsg('❌ MetaMask не найден.');
      return;
    }

    try {
      const accounts: string[] = await window.ethereum.request({
        method: 'eth_requestAccounts',
      });
      const chainId: string = await window.ethereum.request({
        method: 'eth_chainId',
      });

      if (chainId !== SEPOLIA_CHAIN_ID_HEX) {
        try {
          await window.ethereum.request({
            method: 'wallet_switchEthereumChain',
            params: [{ chainId: SEPOLIA_CHAIN_ID_HEX }],
          });
        } catch {
          setMsg('❌ Переключи сеть MetaMask на Sepolia.');
          return;
        }
      }

      setAccount(accounts[0]);
      const w3w = new Web3(window.ethereum);
      setWeb3(w3w);
      const c = new w3w.eth.Contract(TOKEN_ABI as any, TOKEN_CONTRACT_ADDRESS);
      setContract(c);

      // Получаем владельца и баланс
      const contractOwner = await c.methods.owner().call();
      setOwner(contractOwner);
      setIsOwner(accounts[0].toLowerCase() === contractOwner.toLowerCase());

      setMsg('✅ Успешно подключено!');
      await updateBalance(accounts[0], c, w3w);
    } catch (e: any) {
      setMsg(e?.message || '❌ Ошибка подключения');
    }
  };

  // Обновление баланса
  const updateBalance = async (userAccount: string, userContract: any, userWeb3: any) => {
    try {
      setLoadingBalance(true);
      const balanceWei = await userContract.methods.balanceOf(userAccount).call();
      // ✅ Правильное преобразование из Wei
      const balanceEther = userWeb3.utils.fromWei(balanceWei, 'ether');
      setBalance(parseFloat(balanceEther).toFixed(4));
    } catch (e: any) {
      setMsg(`❌ Ошибка загрузки баланса: ${e?.message}`);
    } finally {
      setLoadingBalance(false);
    }
  };

  // ✅ ИСПРАВЛЕННАЯ функция передачи токенов
  const handleTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    if (!web3 || !account || !contract) return setMsg('❌ Сначала подключи MetaMask.');
    if (!transferTo.trim() || !transferAmount.trim())
      return setMsg('❌ Заполни адрес и количество.');
    if (!Web3.utils.isAddress(transferTo)) return setMsg('❌ Некорректный адрес.');

    try {
      setLoadingTransfer(true);
      
      // ✅ ПРАВИЛЬНОЕ преобразование: используем web3.utils.toWei
      const amountWei = web3.utils.toWei(transferAmount, 'ether');
      console.log('📤 Отправляем:', amountWei, 'Wei');

      const tx = await contract.methods.transfer(transferTo.trim(), amountWei).send({
        from: account,
      });

      setMsg(`✅ Передача выполнена: ${tx.transactionHash}`);
      setTransferTo('');
      setTransferAmount('');
      await updateBalance(account, contract, web3);
    } catch (e: any) {
      setMsg(e?.message || '❌ Ошибка передачи');
      console.error('❌ Ошибка:', e);
    } finally {
      setLoadingTransfer(false);
    }
  };

  // ✅ ИСПРАВЛЕННАЯ функция чеканки токенов
  const handleMint = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    if (!web3 || !account || !contract) return setMsg('❌ Сначала подключи MetaMask.');
    if (!isOwner) return setMsg('❌ Только владелец может чеканить токены.');
    if (!mintTo.trim() || !mintAmount.trim())
      return setMsg('❌ Заполни адрес и количество.');
    if (!Web3.utils.isAddress(mintTo)) return setMsg('❌ Некорректный адрес.');

    try {
      setLoadingMint(true);
      
      // ✅ ПРАВИЛЬНОЕ преобразование: используем web3.utils.toWei
      const amountWei = web3.utils.toWei(mintAmount, 'ether');
      console.log('🪙 Чеканим:', amountWei, 'Wei');

      const tx = await contract.methods.mint(mintTo.trim(), amountWei).send({
        from: account,
      });

      setMsg(`✅ Чеканка выполнена: ${tx.transactionHash}`);
      setMintTo('');
      setMintAmount('');
      await updateBalance(account, contract, web3);

      // Обновляем totalSupply
      const newTotalSupply = await contract.methods.totalSupply().call();
      setTotalSupply(newTotalSupply);
    } catch (e: any) {
      setMsg(e?.message || '❌ Ошибка чеканки');
      console.error('❌ Ошибка:', e);
    } finally {
      setLoadingMint(false);
    }
  };

  // Добавить токен в кошелёк (EIP-747)
  const handleAddToWallet = async () => {
    if (!window.ethereum) {
      setMsg('❌ MetaMask не найден.');
      return;
    }

    try {
      const success = await window.ethereum.request({
        method: 'wallet_watchAsset',
        params: {
          type: 'ERC20',
          options: {
            address: TOKEN_CONTRACT_ADDRESS,
            symbol: tokenSymbol,
            decimals: decimals,
            image: undefined,
          },
        },
      });

      if (success) {
        setMsg('✅ Токен добавлен в кошелёк!');
      } else {
        setMsg('⚠️ Добавление отменено.');
      }
    } catch (error: any) {
      setMsg(`❌ Ошибка добавления токена: ${error?.message}`);
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}>
      <div style={{ maxWidth: '800px', margin: '0 auto', padding: '24px' }}>
        {/* Заголовок */}
        <div style={{ textAlign: 'center', marginBottom: '40px', color: 'white' }}>
          <h1 style={{ fontSize: '48px', fontWeight: 'bold', margin: '0 0 8px' }}>
            💰 {tokenName || 'Token'} {tokenSymbol && `(${tokenSymbol})`}
          </h1>
          <p style={{ fontSize: '18px', opacity: 0.9 }}>ERC20 Token Manager на Ethereum Sepolia</p>
        </div>

        {/* Карточка подключения и информации */}
        <div
          style={{
            background: 'white',
            borderRadius: '16px',
            padding: '24px',
            boxShadow: '0 10px 30px rgba(0,0,0,0.2)',
            marginBottom: '24px',
          }}
        >
          <h2 style={{ fontSize: '20px', fontWeight: '600', margin: '0 0 16px', color: '#1f2937' }}>
            🔐 Кошелёк
          </h2>

          {account ? (
            <div>
              <div style={{ padding: '12px', background: '#ecfdf5', borderRadius: '8px', marginBottom: '16px', borderLeft: '4px solid #10b981' }}>
                <p style={{ margin: '0 0 8px', fontSize: '12px', color: '#047857', fontWeight: '600' }}>
                  ✅ ПОДКЛЮЧЕНО
                </p>
                <code style={{ fontSize: '12px', color: '#1f2937', wordBreak: 'break-all', fontFamily: 'monospace' }}>
                  {short(account)}
                </code>
              </div>

              {isOwner && (
                <div style={{ padding: '12px', background: '#fef3c7', borderRadius: '8px', marginBottom: '16px', borderLeft: '4px solid #f59e0b' }}>
                  <p style={{ margin: '0', fontSize: '12px', color: '#92400e', fontWeight: '600' }}>
                    👑 Вы владелец контракта
                  </p>
                </div>
              )}

              {/* Информация о балансе */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '16px' }}>
                <div style={{ padding: '12px', background: '#f3f4f6', borderRadius: '8px' }}>
                  <p style={{ margin: '0 0 4px', fontSize: '12px', color: '#6b7280' }}>Баланс</p>
                  <p style={{ margin: '0', fontSize: '20px', fontWeight: '600', color: '#1f2937' }}>
                    {loadingBalance ? '⏳' : `${balance} ${tokenSymbol}`}
                  </p>
                </div>
                <div style={{ padding: '12px', background: '#f3f4f6', borderRadius: '8px' }}>
                  <p style={{ margin: '0 0 4px', fontSize: '12px', color: '#6b7280' }}>Всего токенов</p>
                  <p style={{ margin: '0', fontSize: '20px', fontWeight: '600', color: '#1f2937' }}>
                    {web3 ? parseFloat(web3.utils.fromWei(totalSupply, 'ether')).toFixed(0) : '0'}
                  </p>
                </div>
              </div>

              {/* Кнопка добавления в кошелёк */}
              <button
                onClick={handleAddToWallet}
                style={{
                  width: '100%',
                  padding: '10px',
                  background: '#3b82f6',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  marginBottom: '16px',
                }}
              >
                🦊 Добавить токен в MetaMask
              </button>

              {/* Обновление баланса */}
              <button
                onClick={() => updateBalance(account, contract, web3)}
                disabled={loadingBalance}
                style={{
                  width: '100%',
                  padding: '10px',
                  background: '#6b7280',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: loadingBalance ? 'not-allowed' : 'pointer',
                }}
              >
                {loadingBalance ? '⏳ Обновление...' : '🔄 Обновить баланс'}
              </button>
            </div>
          ) : (
            <button
              onClick={handleConnect}
              style={{
                width: '100%',
                padding: '12px',
                background: '#667eea',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                fontWeight: '600',
                cursor: 'pointer',
              }}
            >
              🔌 Подключить MetaMask
            </button>
          )}
        </div>

        {/* Сообщение */}
        {msg && (
          <div
            style={{
              padding: '12px',
              background: msg.includes('✅') || msg.includes('👑') ? '#ecfdf5' : '#fef2f2',
              border: `1px solid ${msg.includes('✅') || msg.includes('👑') ? '#d1fae5' : '#fecaca'}`,
              borderRadius: '8px',
              marginBottom: '16px',
              fontSize: '14px',
              color: msg.includes('✅') || msg.includes('👑') ? '#065f46' : '#991b1b',
            }}
          >
            {msg}
          </div>
        )}

        {account && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
            {/* Форма передачи */}
            <div
              style={{
                background: 'white',
                borderRadius: '16px',
                padding: '24px',
                boxShadow: '0 10px 30px rgba(0,0,0,0.2)',
              }}
            >
              <h2 style={{ fontSize: '18px', fontWeight: '600', margin: '0 0 16px', color: '#1f2937' }}>
                ➡️ Передать токены
              </h2>

              <form onSubmit={handleTransfer} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '4px', fontSize: '12px', fontWeight: '600' }}>
                    Адрес получателя:
                  </label>
                  <input
                    type="text"
                    value={transferTo}
                    onChange={(e) => setTransferTo(e.target.value)}
                    placeholder="0x..."
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      borderRadius: '8px',
                      border: '1px solid #e5e7eb',
                      fontSize: '14px',
                      fontFamily: 'monospace',
                      boxSizing: 'border-box',
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', marginBottom: '4px', fontSize: '12px', fontWeight: '600' }}>
                    Количество ({tokenSymbol}):
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={transferAmount}
                    onChange={(e) => setTransferAmount(e.target.value)}
                    placeholder="100"
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      borderRadius: '8px',
                      border: '1px solid #e5e7eb',
                      fontSize: '14px',
                      boxSizing: 'border-box',
                    }}
                  />
                </div>

                <button
                  type="submit"
                  disabled={loadingTransfer}
                  style={{
                    padding: '12px',
                    background: loadingTransfer ? '#d1d5db' : '#10b981',
                    color: 'white',
                    border: 'none',
                    borderRadius: '8px',
                    fontWeight: '600',
                    cursor: loadingTransfer ? 'not-allowed' : 'pointer',
                  }}
                >
                  {loadingTransfer ? '⏳ Отправка...' : '✈️ Отправить'}
                </button>
              </form>
            </div>

            {/* Форма чеканки (только для владельца) */}
            {isOwner && (
              <div
                style={{
                  background: 'white',
                  borderRadius: '16px',
                  padding: '24px',
                  boxShadow: '0 10px 30px rgba(0,0,0,0.2)',
                }}
              >
                <h2 style={{ fontSize: '18px', fontWeight: '600', margin: '0 0 16px', color: '#1f2937' }}>
                  🪙 Чеканить токены
                </h2>

                <form onSubmit={handleMint} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div>
                    <label style={{ display: 'block', marginBottom: '4px', fontSize: '12px', fontWeight: '600' }}>
                      Адрес получателя:
                    </label>
                    <input
                      type="text"
                      value={mintTo}
                      onChange={(e) => setMintTo(e.target.value)}
                      placeholder="0x..."
                      style={{
                        width: '100%',
                        padding: '10px 12px',
                        borderRadius: '8px',
                        border: '1px solid #e5e7eb',
                        fontSize: '14px',
                        fontFamily: 'monospace',
                        boxSizing: 'border-box',
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', marginBottom: '4px', fontSize: '12px', fontWeight: '600' }}>
                      Количество ({tokenSymbol}):
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={mintAmount}
                      onChange={(e) => setMintAmount(e.target.value)}
                      placeholder="100"
                      style={{
                        width: '100%',
                        padding: '10px 12px',
                        borderRadius: '8px',
                        border: '1px solid #e5e7eb',
                        fontSize: '14px',
                        boxSizing: 'border-box',
                      }}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loadingMint}
                    style={{
                      padding: '12px',
                      background: loadingMint ? '#d1d5db' : '#f59e0b',
                      color: 'white',
                      border: 'none',
                      borderRadius: '8px',
                      fontWeight: '600',
                      cursor: loadingMint ? 'not-allowed' : 'pointer',
                    }}
                  >
                    {loadingMint ? '⏳ Чеканка...' : '🔨 Начеканить'}
                  </button>
                </form>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
