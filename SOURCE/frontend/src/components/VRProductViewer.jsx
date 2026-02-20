import React, { useState, Suspense, useEffect, useRef } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls, Stage, useGLTF, Html, useProgress, PresentationControls } from '@react-three/drei';
import { FaTimes, FaCube, FaVrCardboard, FaMobileAlt, FaRedo, FaSearchPlus, FaSearchMinus, FaExpand, FaCompress, FaArrowLeft } from 'react-icons/fa';
import appLogo from '../../assets/app-logo.png';
import dippersCapUrl from '../../assets/dippers_cap.glb';
import baseballCapUrl from '../../assets/baseball_cap.glb';

// Error Boundary Component for 3D content
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    console.error("3D Viewer Error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <Html center>
          <div className="text-white flex flex-col items-center bg-gray-900/80 p-6 rounded-lg">
            <FaTimes className="w-12 h-12 text-red-500 mb-4" />
            <p className="text-lg font-semibold mb-2">Failed to load 3D Model</p>
            <button 
              onClick={() => this.setState({ hasError: false })}
              className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded text-sm transition-colors"
            >
              Retry
            </button>
          </div>
        </Html>
      );
    }

    return this.props.children;
  }
}

// Loader Component
function Loader() {
  const { progress } = useProgress();
  return (
    <Html center>
      <div className="text-white flex flex-col items-center">
        <div className="w-16 h-16 border-4 border-green-500 border-t-transparent rounded-full animate-spin mb-4"></div>
        <p className="text-lg font-semibold">{progress.toFixed(0)}% Loaded</p>
      </div>
    </Html>
  );
}

// Model Component
function Model({ url, scale = 1, autoRotate = false }) {
  const { scene } = useGLTF(url);
  return <primitive object={scene} scale={scale} />;
}

// Fallback Model (if no API model provided)
// Using a reliable Khronos Group sample model (Shoe)
const FALLBACK_MODEL = 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/MaterialsVariantsShoe/glTF-Binary/MaterialsVariantsShoe.glb';

// Demo Product for "Explore VR" mode
const DEMO_PRODUCT = {
  id: 'demo_vr_product_001',
  productId: 'demo_vr_product_001',
  name: 'Sportify Pro Runner VR',
  category: 'Demo Experience',
  price: 149.99,
  finalPrice: 149.99,
  stock: 100,
  description: 'Experience the future of shopping with our interactive VR viewer. Rotate, zoom, and explore every detail.',
  modelUrl: FALLBACK_MODEL,
  variants: [
    { name: 'Midnight Black', color: '#1a1a1a', modelUrl: FALLBACK_MODEL },
    { name: 'Neon Blue', color: '#00f2ff', modelUrl: FALLBACK_MODEL },
    { name: 'Crimson Red', color: '#ff0040', modelUrl: FALLBACK_MODEL }
  ]
};

// Second Demo Product (Dippers Cap)
const DEMO_CAP = {
  id: 'demo_vr_product_002',
  productId: 'demo_vr_product_002',
  name: 'Sportify Dippers Cap',
  category: 'Demo Experience',
  price: 29.99,
  finalPrice: 29.99,
  stock: 50,
  inStock: true,
  description: 'Official Dippers team cap with premium embroidery. Adjustable fit for maximum comfort.',
  modelUrl: dippersCapUrl,
  variants: [
    { name: 'Standard', color: '#0044cc', modelUrl: dippersCapUrl }
  ]
};

// Third Demo Product (Baseball Cap)
const DEMO_BASEBALL_CAP = {
  id: 'demo_vr_product_003',
  productId: 'demo_vr_product_003',
  name: 'Classic Baseball Cap',
  category: 'Demo Experience',
  price: 24.99,
  finalPrice: 24.99,
  stock: 75,
  inStock: true,
  description: 'Classic American baseball cap style. Durable cotton twill with a pre-curved visor.',
  modelUrl: baseballCapUrl,
  variants: [
    { name: 'Navy Blue', color: '#000080', modelUrl: baseballCapUrl }
  ]
};

// Internal component to handle XR Session requests inside Canvas context
const XRManager = ({ onHandlersReady, onSupportUpdate }) => {
  const { gl } = useThree();

  useEffect(() => {
    const checkSupport = async () => {
      let status = {
        arSupported: false,
        vrSupported: false,
        arReason: '',
        vrReason: ''
      };

      // Debug override
      const debugMode = new URLSearchParams(window.location.search).has('debug_xr');
      if (debugMode) {
        console.log('XR Debug Mode Enabled');
        onSupportUpdate && onSupportUpdate({
          arSupported: true,
          vrSupported: true,
          arReason: 'Debug Mode',
          vrReason: 'Debug Mode'
        });
        return;
      }

      if (!navigator.xr) {
        status.arReason = 'WebXR not supported in this browser';
        status.vrReason = 'WebXR not supported in this browser';
      } else {
        const isSecure = window.isSecureContext;
        if (!isSecure) {
          status.arReason = 'HTTPS or localhost required for WebXR';
          status.vrReason = 'HTTPS or localhost required for WebXR';
        } else {
          try {
            status.arSupported = await navigator.xr.isSessionSupported('immersive-ar');
            if (!status.arSupported) status.arReason = 'Device not compatible (No ARCore/ARKit)';
          } catch (e) {
            console.warn('AR Check Error:', e);
            status.arReason = 'Error checking AR support';
          }

          try {
            status.vrSupported = await navigator.xr.isSessionSupported('immersive-vr');
            if (!status.vrSupported) status.vrReason = 'VR headset not detected';
          } catch (e) {
            console.warn('VR Check Error:', e);
            status.vrReason = 'Error checking VR support';
          }
        }
      }

      if (onSupportUpdate) {
        onSupportUpdate(status);
      }
    };

    checkSupport();

    const handlers = {
      enterAR: async () => {
        if (!navigator.xr) {
          console.error('WebXR not supported');
          return;
        }
        try {
          // Double check support before launching
          const supported = await navigator.xr.isSessionSupported('immersive-ar');
          if (!supported) {
            console.warn('AR not supported, aborting launch');
            return;
          }
          
          const session = await navigator.xr.requestSession('immersive-ar', { 
            requiredFeatures: ['hit-test'],
            optionalFeatures: ['dom-overlay'],
            domOverlay: { root: document.body } 
          });
          
          session.addEventListener('end', () => {
             // AR Session ended
          });

          gl.xr.setSession(session);
        } catch (e) {
          console.error('AR Launch Error:', e);
          // Don't use alert, console is enough as UI should handle feedback
        }
      },
      enterVR: async () => {
        if (!navigator.xr) {
           console.error('WebXR not supported');
           return;
        }
        try {
          const supported = await navigator.xr.isSessionSupported('immersive-vr');
          if (!supported) {
             console.warn('VR not supported, aborting launch');
             return;
          }
          
          const session = await navigator.xr.requestSession('immersive-vr');
          session.addEventListener('end', () => {
             console.log('VR Session ended');
          });
          
          gl.xr.setSession(session);
        } catch (e) {
          console.error('VR Launch Error:', e);
        }
      },
      exitXR: async () => {
        try {
          if (gl.xr.isPresenting) {
            await gl.xr.getSession()?.end();
          }
        } catch (e) {
          console.error('Exit XR Error:', e);
        }
      }
    };

    if (onHandlersReady) {
      onHandlersReady(handlers);
    }
  }, [gl, onHandlersReady, onSupportUpdate]);

  return null;
};

const VRProductViewer = ({ product, onClose, onAddToCart }) => {
  const [activeDemo, setActiveDemo] = useState('shoe');
  // Use passed product or fallback to demo product
  const displayProduct = product || (
    activeDemo === 'shoe' ? DEMO_PRODUCT : 
    activeDemo === 'cap' ? DEMO_CAP : 
    DEMO_BASEBALL_CAP
  );
  
  const [modelUrl, setModelUrl] = useState(null);
  const [rotationSpeed, setRotationSpeed] = useState(0); // 0 = manual, >0 = auto
  const [zoom, setZoom] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [xrHandlers, setXrHandlers] = useState(null);
  const [activeViewMode, setActiveViewMode] = useState('3d');
  const [xrSupport, setXrSupport] = useState({
    arSupported: false,
    vrSupported: false,
    arReason: 'Checking compatibility...',
    vrReason: 'Checking compatibility...'
  });
  const [arSimulationMode, setArSimulationMode] = useState(false);
  const videoRef = useRef(null);
  const viewerRef = useRef(null);
  const orbitControlsRef = useRef(null);

  useEffect(() => {
    if (displayProduct) {
      // Initialize with default model
      let url = displayProduct.modelUrl || FALLBACK_MODEL;
      
      // If product has variants, select the first one by default if not selected
      if (displayProduct.variants && displayProduct.variants.length > 0 && !selectedVariant) {
        setSelectedVariant(displayProduct.variants[0]);
        if (displayProduct.variants[0].modelUrl) {
          url = displayProduct.variants[0].modelUrl;
        }
      }
      
      setModelUrl(url);
    }
  }, [displayProduct]);

  // Update model when variant changes
  useEffect(() => {
    if (selectedVariant && selectedVariant.modelUrl) {
      setModelUrl(selectedVariant.modelUrl);
    }
  }, [selectedVariant]);

  const handleEnterAR = async () => {
    // If native AR is supported, use it
    if (xrSupport.arSupported && xrHandlers?.enterAR) {
      xrHandlers.enterAR();
      setActiveViewMode('ar');
      setArSimulationMode(false);
      return;
    }

    // Fallback: AR Simulation (Webcam)
    try {
      setArSimulationMode(true);
      setActiveViewMode('ar');
      
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
    } catch (err) {
      console.error("Failed to access camera for AR simulation:", err);
      alert("Camera access denied. Cannot enable AR simulation.");
      setArSimulationMode(false);
      setActiveViewMode('3d');
    }
  };

  const handleEnterVR = () => {
    // If native VR is supported, use it
    if (xrSupport.vrSupported && xrHandlers?.enterVR) {
      xrHandlers.enterVR();
      setActiveViewMode('vr');
      return;
    }

    // Fallback: Fullscreen Simulation
    toggleFullscreen();
    setActiveViewMode('vr');
    // Optional: Add stereo effect or split screen simulation here in future
    alert("VR Headset not detected. Entering Fullscreen 3D mode.");
  };

  const handleExitModes = () => {
    if (xrHandlers?.exitXR) xrHandlers.exitXR();
    
    // Stop camera if simulating
    if (videoRef.current && videoRef.current.srcObject) {
      const tracks = videoRef.current.srcObject.getTracks();
      tracks.forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
    
    setArSimulationMode(false);
    setActiveViewMode('3d');
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      viewerRef.current.requestFullscreen().catch(err => {
        console.error(`Error attempting to enable full-screen mode: ${err.message} (${err.name})`);
      });
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  // Removed explicit null check to allow demo product rendering
  // if (!product) return null;

  return (
    <div ref={viewerRef} className="fixed inset-0 z-[100] bg-gray-900 flex flex-col text-white">
      {/* Header / Toolbar */}
      <div className="flex items-center justify-between p-4 bg-gray-800 border-b border-gray-700 relative" style={{ height: '80px', overflow: 'visible' }}>
        <div className="flex items-center w-1/4" style={{ overflow: 'visible' }}>
          <button
            aria-label="Back"
            onClick={() => {
              if (window.history.length > 1) {
                window.history.back()
              } else if (onClose) {
                onClose()
              }
            }}
            className="p-2 hover:bg-gray-700 rounded-full transition-colors mr-2"
            title="Back"
          >
            <FaArrowLeft className="w-5 h-5 text-green-400" />
          </button>
          <div 
            className="flex items-center justify-center flex-shrink-0"
            style={{ height: '60px', overflow: 'visible' }}
          >
            <img 
              src={appLogo} 
              alt="SPORTIFY Logo" 
              className="object-contain"
              style={{ 
                height: '180px',
                maxHeight: '190px',
                maxWidth: '220px',
                width: 'auto',
                display: 'block',
                background: 'transparent',
                marginTop: '-60px',
                marginBottom: '-60px',
                filter: 'brightness(0) saturate(100%) invert(67%) sepia(93%) saturate(1352%) hue-rotate(95deg) brightness(96%) contrast(88%)',
                WebkitFilter: 'brightness(0) saturate(100%) invert(67%) sepia(93%) saturate(1352%) hue-rotate(95deg) brightness(96%) contrast(88%)'
              }}
            />
          </div>
        </div>

        <div className="absolute left-1/2 top-1/2 transform -translate-x-1/2 -translate-y-1/2 flex items-center gap-3">
          <h2 className="text-xl font-bold text-green-400 whitespace-nowrap">{displayProduct.name}</h2>
        </div>
        
        <div className="flex items-center justify-end gap-2 w-1/4">
          <button 
            onClick={toggleFullscreen}
            className="p-2 hover:bg-gray-700 rounded-full transition-colors"
            title="Toggle Fullscreen"
          >
            {isFullscreen ? <FaCompress /> : <FaExpand />}
          </button>
          
          <button 
            onClick={onClose}
            className="p-2 hover:bg-red-500/20 hover:text-red-500 rounded-full transition-colors ml-2"
            title="Close Viewer"
          >
            <FaTimes className="w-6 h-6" />
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 relative overflow-hidden flex">
        
        {/* AR Webcam Background */}
        {arSimulationMode && (
          <video 
            ref={videoRef} 
            autoPlay 
            playsInline 
            muted 
            className="absolute inset-0 object-cover w-full h-full z-0" 
          />
        )}

        {/* Sidebar Controls */}
        <div className="w-64 bg-gray-800 p-4 flex flex-col gap-6 border-r border-gray-700 z-10 overflow-y-auto" style={{ maxHeight: 'calc(100vh - 80px)' }}>
          <div>
            <h3 className="text-sm font-semibold text-gray-400 uppercase mb-3">View Modes</h3>
            <div className="flex flex-col gap-2">
              <button 
                onClick={handleExitModes}
                className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors text-left ${activeViewMode === '3d' ? 'bg-green-500/20 text-green-400 border-green-500/50' : 'bg-gray-700 text-gray-400 border-transparent hover:bg-gray-600'}`}
              >
                <FaCube />
                <span>3D View</span>
              </button>
              
              <button 
                onClick={handleEnterAR}
                className={`flex items-center gap-3 p-3 rounded-lg border transition-colors text-left ${
                  activeViewMode === 'ar' ? 'bg-green-500/20 text-green-400 border-green-500/50' : 'bg-gray-700 text-gray-400 border-transparent hover:bg-gray-600'
                } cursor-pointer`}
              >
                <FaMobileAlt className="flex-shrink-0" />
                <div className="flex flex-col overflow-hidden">
                  <span className="whitespace-nowrap">AR View {xrSupport.arSupported ? '(Mobile)' : '(Simulated)'}</span>
                  {!xrSupport.arSupported && (
                    <span className="text-[10px] text-gray-500 truncate w-full">Webcam Simulation Active</span>
                  )}
                </div>
              </button>
              
              <button 
                onClick={handleEnterVR}
                className={`flex items-center gap-3 p-3 rounded-lg border transition-colors text-left ${
                  activeViewMode === 'vr' ? 'bg-green-500/20 text-green-400 border-green-500/50' : 'bg-gray-700 text-gray-400 border-transparent hover:bg-gray-600'
                } cursor-pointer`}
              >
                <FaVrCardboard className="flex-shrink-0" />
                <div className="flex flex-col overflow-hidden">
                  <span className="whitespace-nowrap">VR Experience</span>
                  {!xrSupport.vrSupported && (
                    <span className="text-[10px] text-gray-500 truncate w-full">Simulation Mode</span>
                  )}
                </div>
              </button>
            </div>
            <p className="text-xs text-gray-500 mt-2">
              * AR/VR modes use simulation on unsupported devices.
            </p>
            
            {/* Warning for insecure context */}
            {(!xrSupport.arSupported && xrSupport.arReason.includes('HTTPS')) && (
              <div className="bg-yellow-500/10 border border-yellow-500/50 p-3 rounded-lg text-yellow-500 text-xs mt-3">
                <p className="font-bold mb-1">⚠️ Connection Insecure</p>
                <p>AR features require HTTPS or localhost. If testing on mobile via IP, enable "Insecure origins treated as secure" in chrome://flags.</p>
              </div>
            )}
          </div>

          <div>
            <h3 className="text-sm font-semibold text-gray-400 uppercase mb-3">Controls</h3>
            <div className="grid grid-cols-2 gap-2">
              <button 
                onClick={() => setRotationSpeed(prev => prev === 0 ? 1 : 0)}
                className={`p-3 rounded-lg flex flex-col items-center gap-2 transition-colors ${rotationSpeed > 0 ? 'bg-green-600 text-white' : 'bg-gray-700 hover:bg-gray-600'}`}
              >
                <FaRedo className={rotationSpeed > 0 ? 'animate-spin' : ''} />
                <span className="text-xs">Auto Rotate</span>
              </button>
              
              <button 
                onClick={() => {
                  setZoom(1);
                  if (orbitControlsRef.current) {
                    orbitControlsRef.current.reset();
                  }
                }}
                className="p-3 bg-gray-700 hover:bg-gray-600 rounded-lg flex flex-col items-center gap-2"
              >
                <FaSearchPlus />
                <span className="text-xs">Reset View</span>
              </button>
            </div>
          </div>

          <div className="mt-auto flex flex-col gap-4">
            {/* Demo Selector (only visible in demo mode) */}
            {!product && (
              <div className="bg-gray-700/50 p-3 rounded-lg border border-gray-600/50">
                <h4 className="font-semibold text-xs text-gray-400 mb-2 uppercase tracking-wider">Select Demo Product</h4>
                <div className="grid grid-cols-1 gap-2">
                  <button 
                    onClick={() => setActiveDemo('shoe')}
                    className={`py-2 px-3 text-xs font-bold rounded transition-all duration-200 text-left flex justify-between items-center ${
                      activeDemo === 'shoe' 
                        ? 'bg-green-600 text-white shadow-lg shadow-green-900/50 ring-1 ring-green-400' 
                        : 'bg-gray-800 text-gray-400 hover:bg-gray-600 hover:text-white'
                    }`}
                  >
                    <span>Pro Runner</span>
                    {activeDemo === 'shoe' && <span className="w-2 h-2 rounded-full bg-white"></span>}
                  </button>
                  <button 
                    onClick={() => setActiveDemo('cap')}
                    className={`py-2 px-3 text-xs font-bold rounded transition-all duration-200 text-left flex justify-between items-center ${
                      activeDemo === 'cap' 
                        ? 'bg-green-600 text-white shadow-lg shadow-green-900/50 ring-1 ring-green-400' 
                        : 'bg-gray-800 text-gray-400 hover:bg-gray-600 hover:text-white'
                    }`}
                  >
                    <span>Dippers Cap</span>
                    {activeDemo === 'cap' && <span className="w-2 h-2 rounded-full bg-white"></span>}
                  </button>
                  <button 
                    onClick={() => setActiveDemo('baseball_cap')}
                    className={`py-2 px-3 text-xs font-bold rounded transition-all duration-200 text-left flex justify-between items-center ${
                      activeDemo === 'baseball_cap' 
                        ? 'bg-green-600 text-white shadow-lg shadow-green-900/50 ring-1 ring-green-400' 
                        : 'bg-gray-800 text-gray-400 hover:bg-gray-600 hover:text-white'
                    }`}
                  >
                    <span>Baseball Cap</span>
                    {activeDemo === 'baseball_cap' && <span className="w-2 h-2 rounded-full bg-white"></span>}
                  </button>
                </div>
              </div>
            )}

            <div className="bg-gray-700/50 p-3 rounded-lg">
              <h4 className="font-medium text-sm mb-1">Product Details</h4>
              <p className="text-xs text-gray-400 mb-1">
                Price: <span className="text-white text-lg font-bold">${displayProduct.finalPrice || displayProduct.price || 0}</span>
              </p>
              <p className="text-xs text-gray-400 mb-3">
                Stock: <span className={displayProduct.stock > 0 ? 'text-green-400' : 'text-red-400'}>
                  {displayProduct.stock > 0 ? `${displayProduct.stock} Available` : 'Out of Stock'}
                </span>
              </p>
              
              <button
                onClick={() => onAddToCart && onAddToCart(displayProduct, 1)}
                disabled={!displayProduct.stock || displayProduct.stock <= 0}
                className="w-full py-2 bg-green-600 hover:bg-green-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white text-sm font-bold rounded transition-colors"
              >
                Add to Cart
              </button>
            </div>
          </div>
        </div>

        {/* 3D Canvas */}
        <div className={`flex-1 relative ${arSimulationMode ? 'bg-transparent' : 'bg-gradient-to-b from-gray-800 to-gray-900'} z-10 transition-colors duration-300`}>
          <Canvas shadows dpr={[1, 2]} camera={{ fov: 45, position: [0, 0, 4] }} gl={{ alpha: true }}>
            <XRManager onHandlersReady={setXrHandlers} onSupportUpdate={setXrSupport} />
            <ErrorBoundary>
              <Suspense fallback={<Loader />}>
                <Stage environment="city" intensity={0.5} contactShadow={true} shadowBias={-0.0015}>
                  {modelUrl && (
                    <PresentationControls 
                      speed={1.5} 
                      global 
                      zoom={0.7} 
                      polar={[-0.1, Math.PI / 4]}
                    >
                      <Model url={modelUrl} autoRotate={rotationSpeed > 0} />
                    </PresentationControls>
                  )}
                </Stage>
              </Suspense>
            </ErrorBoundary>
            <OrbitControls 
              ref={orbitControlsRef}
              autoRotate={rotationSpeed > 0} 
              autoRotateSpeed={rotationSpeed * 2} 
            />
          </Canvas>
          
        </div>
      </div>
    </div>
  );
};

export default VRProductViewer;
