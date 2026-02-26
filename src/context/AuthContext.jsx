import { createContext, useContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [sessionExpiry, setSessionExpiry] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const storedUser = localStorage.getItem('currentUser');
    const storedExpiry = localStorage.getItem('sessionExpiry');

    if (storedUser && storedExpiry) {
      const expiryTime = parseInt(storedExpiry);
      if (Date.now() < expiryTime) {
        setUser(JSON.parse(storedUser));
        setSessionExpiry(expiryTime);
      } else {
        logout();
      }
    }
  }, []);

  useEffect(() => {
    if (!sessionExpiry) return;

    const checkSession = setInterval(() => {
      if (Date.now() >= sessionExpiry) {
        logout();
      }
    }, 1000);

    return () => clearInterval(checkSession);
  }, [sessionExpiry]);

  const register = (name, email, password) => {
    const users = JSON.parse(localStorage.getItem('users') || '[]');
    
    if (users.find(u => u.email === email)) {
      return { success: false, message: 'Email already registered' };
    }

    const newUser = { name, email, password };
    users.push(newUser);
    localStorage.setItem('users', JSON.stringify(users));
    
    return { success: true, message: 'Registration successful' };
  };

  const login = (email, password) => {
    const users = JSON.parse(localStorage.getItem('users') || '[]');
    const foundUser = users.find(u => u.email === email && u.password === password);

    if (!foundUser) {
      return { success: false, message: 'Invalid credentials' };
    }

    const expiry = Date.now() + 5 * 60 * 1000; // 5 minutes
    const userWithoutPassword = { name: foundUser.name, email: foundUser.email };
    
    setUser(userWithoutPassword);
    setSessionExpiry(expiry);
    localStorage.setItem('currentUser', JSON.stringify(userWithoutPassword));
    localStorage.setItem('sessionExpiry', expiry.toString());

    return { success: true, message: 'Login successful' };
  };

  const logout = () => {
    setUser(null);
    setSessionExpiry(null);
    localStorage.removeItem('currentUser');
    localStorage.removeItem('sessionExpiry');
    navigate('/login');
  };

  const updateProfile = (name, email, password) => {
    const users = JSON.parse(localStorage.getItem('users') || '[]');
    const userIndex = users.findIndex(u => u.email === user.email);

    if (userIndex !== -1) {
      users[userIndex] = { name, email, password };
      localStorage.setItem('users', JSON.stringify(users));
      
      const updatedUser = { name, email };
      setUser(updatedUser);
      localStorage.setItem('currentUser', JSON.stringify(updatedUser));
      
      return { success: true, message: 'Profile updated successfully' };
    }

    return { success: false, message: 'User not found' };
  };

  const getRemainingTime = () => {
    if (!sessionExpiry) return 0;
    const remaining = Math.max(0, sessionExpiry - Date.now());
    return Math.floor(remaining / 1000);
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      register, 
      login, 
      logout, 
      updateProfile,
      getRemainingTime,
      isAuthenticated: !!user 
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};
