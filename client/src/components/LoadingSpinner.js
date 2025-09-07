import React from 'react';

const LoadingSpinner = ({ size = 'large', text = 'Loading...' }) => {
  const spinnerSize = size === 'small' ? '20px' : size === 'medium' ? '30px' : '40px';
  
  return (
    <div className="loading-container">
      <div 
        className="spinner" 
        style={{ 
          width: spinnerSize, 
          height: spinnerSize,
          borderWidth: size === 'small' ? '2px' : '4px'
        }}
      ></div>
      {text && <div className="loading-text">{text}</div>}
    </div>
  );
};

export default LoadingSpinner;

