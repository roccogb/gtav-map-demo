import React, { useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';

const icons = {
  mission: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 2L2 7L12 12L22 7L12 2Z" fill="#FFD700" stroke="#000" stroke-width="2"/><path d="M2 17L12 22L22 17" stroke="#FFD700" stroke-width="2"/><path d="M2 12L12 17L22 12" stroke="#FFD700" stroke-width="2"/></svg>`,
  garage: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="3" y="8" width="18" height="12" fill="#4CAF50" stroke="#000" stroke-width="2"/><path d="M3 12H21" stroke="#000" stroke-width="2"/></svg>`,
  casa: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M3 12L12 3L21 12V20H15V14H9V20H3V12Z" fill="#2196F3" stroke="#000" stroke-width="2"/></svg>`,
  store: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="4" y="4" width="16" height="16" fill="#FF9800" stroke="#000" stroke-width="2"/><text x="12" y="16" text-anchor="middle" font-size="12" fill="#000">$</text></svg>`
};

const locations = [
  { id: 1,  name: "Franklin's House", description: "Casa de Franklin en Vinewood Hills", type: 'casa',   coords: [-118.38, 34.10], color: '#2196F3' },
  { id: 2,  name: "Michael's Mansion", description: "Mansión de Michael en Rockford Hills",     type: 'casa',   coords: [-118.50, 34.15], color: '#2196F3' },
  { id: 3,  name: "Trevor's Trailer",  description: "Trailer de Trevor en Sandy Shores",        type: 'casa',   coords: [-117.90, 34.30], color: '#2196F3' },
  { id: 4,  name: "Los Santos Customs",description: "Taller mecánico y personalización",        type: 'garage', coords: [-118.35, 34.05], color: '#4CAF50' },
  { id: 5,  name: "Ammu-Nation",       description: "Tienda de armas",                          type: 'store',  coords: [-118.42, 34.08], color: '#FF9800' },
  { id: 6,  name: "Mission: The Jewel Store Job", description: "Atraco a joyería - Misión principal", type: 'mission', coords: [-118.45, 34.12], color: '#FFD700' },
  { id: 7,  name: "Grove Street",      description: "Barrio icónico de Los Santos",             type: 'mission', coords: [-118.28, 34.00], color: '#FFD700' },
  { id: 8,  name: "Vinewood Sign",     description: "Letrero icónico de Vinewood",              type: 'mission', coords: [-118.32, 34.13], color: '#FFD700' },
  { id: 9,  name: "Los Santos Airport",description: "Aeropuerto Internacional",                 type: 'garage',  coords: [-118.40, 33.95], color: '#4CAF50' },
  { id: 10, name: "24/7 Convenience Store", description: "Tienda de conveniencia",             type: 'store',   coords: [-118.25, 34.07], color: '#FF9800' }
];

const legend = [
  { key: 'mission', label: 'Misión' },
  { key: 'casa',    label: 'Casa' },
  { key: 'garage',  label: 'Garage' },
  { key: 'store',   label: 'Tienda' },
];

function waitForVisible(el, tries = 20) {
  return new Promise((resolve, reject) => {
    const tick = () => {
      if (!el) return reject(new Error('container null'));
      const { width, height } = el.getBoundingClientRect();
      if (width > 0 && height > 0) return resolve();
      if (tries <= 0) return reject(new Error('container never became visible'));
      setTimeout(() => tick(--tries), 50);
    };
    tick();
  });
}

export default function App() {
  const [view, setView] = useState('home');
  const mapContainer = useRef(null);
  const map = useRef(null);
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(window.innerWidth > 1024);

  useEffect(() => {
    const handleResize = () => {
      setSidebarOpen(window.innerWidth > 1024);
      if (map.current) map.current.resize();
    };
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
    };
  }, []);

  useEffect(() => {
    setTimeout(() => map.current && map.current.resize(), 0);
  }, [sidebarOpen]);

  useEffect(() => {
    let cancelled = false;

    const init = async () => {
      if (view !== 'map') return;

      
      if (map.current) {
        requestAnimationFrame(() => map.current && map.current.resize());
        return;
      }

      await waitForVisible(mapContainer.current).catch(() => {});
      if (cancelled) return;

      

      const m = new maplibregl.Map({
        container: mapContainer.current,
        style: {
          version: 8,
          sources: {
            'osm-tiles': {
              type: 'raster',
              tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
              tileSize: 256,
              attribution: '© OpenStreetMap contributors',
            },
          },
          layers: [{ id: 'osm-tiles', type: 'raster', source: 'osm-tiles' }],
        },
        center: [-118.35, 34.08],
        zoom: 11,
      });

      map.current = m;

      m.getCanvas().addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        try { m.resize(); } catch {}
      });

      m.on('load', () => {
        if (cancelled) return;
        setMapLoaded(true);

        locations.forEach((location) => {
          const el = document.createElement('div');
          el.innerHTML = icons[location.type];
          el.style.cursor = 'pointer';
          el.style.width = '32px';
          el.style.height = '32px';

          const popup = new maplibregl.Popup({ offset: 25 }).setHTML(`
            <div style="min-width:200px;">
              <h3 style="margin:0 0 8px 0;font-weight:bold;color:#333;">${location.name}</h3>
              <p style="margin:0;color:#666;font-size:14px;">${location.description}</p>
            </div>
          `);

          new maplibregl.Marker({ element: el })
            .setLngLat(location.coords)
            .setPopup(popup)
            .addTo(m);

          el.addEventListener('click', () => {
            setSelectedLocation(location);
            m.flyTo({ center: location.coords, zoom: 15, duration: 1200 });
            if (window.innerWidth <= 1024) setSidebarOpen(false);
          });
        });

        requestAnimationFrame(() => m.resize());
        setTimeout(() => m.resize(), 150);
      });
    };

    init();

    return () => {
      cancelled = true;
      if (map.current && view !== 'map') {
        try { map.current.remove(); } catch {}
        map.current = null;
        setMapLoaded(false);
        setSelectedLocation(null);
      }
    };
  }, [view]);

  const resetView = () => {
    if (!map.current) return;
    map.current.flyTo({ center: [-118.35, 34.08], zoom: 11, duration: 900 });
    setSelectedLocation(null);
  };

  
  if (view === 'home') {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', fontFamily: 'Inter, Segoe UI, sans-serif', color: '#222' }}>
        <header style={{
          background: '#f5f5f5',
          color: '#222',
          padding: '16px 24px',
          borderBottom: '1px solid #ddd'
        }}>
          <div style={{
            maxWidth: 1200,
            margin: '0 auto',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 600 }}>GTA V – Los Santos Explorer</h1>
          </div>
        </header>

        <main style={{ flex: 1, background: '#fff' }}>
          <section style={{
            maxWidth: 1200, margin: '0 auto', padding: '64px 24px',
            display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 32
          }}>
            <div>
              <h2 style={{ fontSize: 38, margin: '0 0 12px 0', lineHeight: 1.2, fontWeight: 700 }}>
                Recorre nuestra <span style={{ color: '#333' }}>Ciudad de Los Santos</span>
              </h2>
              <p style={{ fontSize: 18, opacity: .9, marginBottom: 24 }}>
                Mapa interactivo para el Trabajo Práctico (IDS), inspirado en GTA V. Casas, misiones,
                garajes y tiendas con popups y transiciones suaves.
              </p>

              <button
                onClick={() => setView('map')}
                style={{
                  background: '#222',
                  color: '#fff',
                  border: '1px solid #222',
                  padding: '12px 20px',
                  borderRadius: 6,
                  fontWeight: 600,
                  cursor: 'pointer'
                }}>
                Entrar al mapa
              </button>
            </div>

            <div style={{
              background: '#fafafa',
              border: '1px solid #e6e6e6',
              borderRadius: 10,
              padding: 18
            }}>
              <p style={{ margin: 0 }}>
                • Hecho con <strong>React</strong> + <strong>MapLibre GL</strong><br />
                • Marcadores SVG con popups<br />
                • Lista de ubicaciones y fly-to animado<br />
                • Sidebar responsive con scroll propio
              </p>
              <div style={{ height: 12 }} />
              <small style={{ color: '#555' }}>
                Tip: usá <strong>“Vista general”</strong> para volver al encuadre inicial.
              </small>
            </div>
          </section>

          <section id="features" style={{ maxWidth: 1200, margin: '0 auto', padding: '0 24px 64px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0,1fr))', gap: 16 }}>
              {[
                { t: 'Misión', d: 'Puntos icónicos de la historia.' },
                { t: 'Casa', d: 'Hogares de los protagonistas.' },
                { t: 'Garage', d: 'Talleres y personalización.' },
                { t: 'Tienda', d: 'Comercios y conveniencia.' },
              ].map((c, i) => (
                <div key={i} style={{
                  background: '#fff',
                  border: '1px solid #e6e6e6',
                  borderRadius: 10,
                  padding: 16
                }}>
                  <h3 style={{ margin: '0 0 6px 0', color: '#222', fontSize: 16 }}>{c.t}</h3>
                  <p style={{ margin: 0, color: '#555' }}>{c.d}</p>
                </div>
              ))}
            </div>
          </section>
        </main>

        <footer style={{
          background: '#f5f5f5',
          color: '#555',
          padding: '16px 24px',
          textAlign: 'center',
          fontSize: 14,
          borderTop: '1px solid #ddd'
        }}>
          TP 1 IDS FIUBA – Rocco Grassano Barbieri (114105) – Santiago Del Monaco (113479)
        </footer>
      </div>
    );
  }

  
  return (
    <div style={{ width: '100vw', height: '100vh', display: 'flex', flexDirection: 'column', fontFamily: 'Inter, Segoe UI, sans-serif', color: '#222' }}>
      
      <div style={{
        position: 'relative',
        background: '#f5f5f5',
        color: '#222',
        padding: '16px 20px',
        borderBottom: '1px solid #ddd'
      }}>
        <button
          onClick={() => setView('home')}
          style={{
            position: 'absolute',
            left: 12,
            top: '50%',
            transform: 'translateY(-50%)',
            background: '#fff',
            color: '#222',
            border: '1px solid #ccc',
            padding: '8px 12px',
            borderRadius: 6,
            fontWeight: 600,
            cursor: 'pointer'
          }}
        >
          ← Volver al inicio
        </button>

        <div style={{ maxWidth: 1400, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <div style={{ marginLeft: 130 }}>
            <h1 style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>GTA V – Los Santos Explorer</h1>
            <p style={{ margin: '4px 0 0 0', color: '#555', fontSize: 13 }}>Recorre Los Santos con nuestro mapa interactivo</p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              style={{
                background: '#fff',
                color: '#222',
                border: '1px solid #ccc',
                padding: '8px 12px',
                borderRadius: 6,
                fontWeight: 600,
                cursor: 'pointer',
                display: window.innerWidth > 1024 ? 'none' : 'block',
              }}
            >
              Menú
            </button>
            <button
              onClick={resetView}
              style={{
                background: '#fff',
                color: '#222',
                border: '1px solid #ccc',
                padding: '8px 14px',
                borderRadius: 6,
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              Vista general
            </button>
          </div>
        </div>
      </div>

      <div style={{ flex: 1, display: 'flex', minHeight: 0 }}>
        
        <div
          style={{
            width: 320, background: '#fff', boxShadow: '2px 0 10px rgba(0,0,0,0.06)',
            position: window.innerWidth <= 1024 ? 'absolute' : 'relative',
            zIndex: 5, height: '100%',
            transform: sidebarOpen ? 'translateX(0)' : 'translateX(-100%)',
            transition: 'transform 0.3s ease',
            display: 'flex', flexDirection: 'column', minHeight: 0
          }}
        >
          <div style={{ padding: 20, flex: 1, minHeight: 0, overflowY: 'auto' }}>
            <h2 style={{ margin: '0 0 16px 0', fontSize: 18 }}>Ubicaciones</h2>

            <div style={{ marginBottom: 16 }}>
              {legend.map(item => (
                <div key={item.key} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8, fontSize: 13 }}>
                  <div dangerouslySetInnerHTML={{ __html: icons[item.key] }} style={{ width: 20, height: 20 }} />
                  <span style={{ color: '#555' }}>{item.label}</span>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {locations.map(loc => (
                <div
                  key={loc.id}
                  onClick={() => {
                    if (!map.current) return;
                    map.current.flyTo({ center: loc.coords, zoom: 15, duration: 1200 });
                    setSelectedLocation(loc);
                    if (window.innerWidth <= 1024) setSidebarOpen(false);
                  }}
                  style={{
                    padding: 12,
                    background: selectedLocation?.id === loc.id ? '#f2f4f7' : '#fafafa',
                    border: '1px solid #e8e8e8',
                    borderRadius: 8, cursor: 'pointer'
                  }}
                >
                  <strong style={{ color: '#222' }}>{loc.name}</strong>
                  <p style={{ margin: 0, fontSize: 13, color: '#555' }}>{loc.description}</p>
                </div>
              ))}
            </div>
          </div>

          {selectedLocation && (
            <div
              style={{
                position: 'sticky', bottom: 0,
                padding: 15,
                background: '#f5f5f5',
                color: '#222',
                borderTop: '1px solid #e0e0e0'
              }}
            >
              <h3 style={{ margin: '0 0 6px 0', fontSize: 16 }}>Ubicación seleccionada</h3>
              <p style={{ margin: 0, fontSize: 14, fontWeight: 600 }}>{selectedLocation.name}</p>
              <p style={{ margin: '6px 0 0 0', fontSize: 12, color: '#555' }}>
                Lat: {selectedLocation.coords[1].toFixed(4)}, Lng: {selectedLocation.coords[0].toFixed(4)}
              </p>
            </div>
          )}
        </div>

        
        <div style={{ flex: 1, position: 'relative', minWidth: 0 }}>
          <div ref={mapContainer} style={{ width: '100%', height: '100%' }} />
          {!mapLoaded && (
            <div style={{
              position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)',
              background: '#fff', padding: '20px 40px', borderRadius: 10, boxShadow: '0 4px 6px rgba(0,0,0,0.08)', textAlign: 'center'
            }}>
              <div style={{
                width: 40, height: 40, border: '4px solid #f0f0f0', borderTop: '4px solid #222',
                borderRadius: '50%', margin: '0 auto 10px', animation: 'spin 1s linear infinite'
              }} />
              <p style={{ margin: 0, color: '#555' }}>Cargando mapa...</p>
            </div>
          )}

          <div style={{
            position: 'absolute', top: 20, left: 20, background: '#fff',
            padding: '12px 16px', borderRadius: 10, boxShadow: '0 2px 10px rgba(0,0,0,.06)',
            border: '1px solid #eee'
          }}>
            <p style={{ margin: 0, fontSize: 13, color: '#222', fontWeight: 600 }}>
              Tema 2 Los Santos - IDS
            </p>
            <p style={{ margin: '4px 0 0 0', fontSize: 12, color: '#555' }}>
              {locations.length} ubicaciones representadas
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
