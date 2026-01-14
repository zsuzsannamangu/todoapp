import { useEffect } from 'react';

const Favicon = () => {
  useEffect(() => {
    // Create an SVG favicon inspired by react-icons FaCheckSquare
    // Using a checkmark in a square design similar to FaCheckSquare from react-icons
    const svgIcon = `
      <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
        <defs>
          <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" style="stop-color:#667eea;stop-opacity:1" />
            <stop offset="100%" style="stop-color:#764ba2;stop-opacity:1" />
          </linearGradient>
        </defs>
        <rect width="32" height="32" fill="url(#grad)" rx="6"/>
        <path d="M8 16l4 4 8-8" stroke="white" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
        <rect x="6" y="6" width="20" height="20" stroke="white" stroke-width="2" fill="none" rx="3"/>
      </svg>
    `;

    // Update or create favicon link
    let link = document.querySelector("link[rel*='icon']");
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.getElementsByTagName('head')[0].appendChild(link);
    }
    
    link.type = 'image/svg+xml';
    link.href = `data:image/svg+xml,${encodeURIComponent(svgIcon)}`;
  }, []);

  return null; // This component doesn't render anything
};

export default Favicon;
