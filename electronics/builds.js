const W = (u, m) => m.map(([a, p]) => [u, a, 'pico', p]);
export const oledWires = (u = 'oled') => W(u, [['GND', 'GND#38'], ['VCC', '3V3(OUT)'], ['SCL', 'GP5'], ['SDA', 'GP4']]);
const P = (...ids) => ids.map((id) => ({ uid: ['ws_lora_915', 'ws_lora_868'].includes(id) ? 'lora' : /^ant/.test(id) ? 'ant' : /^box/.test(id) ? 'box' : /^lipo/.test(id) ? 'bat' : id, id }));
export const PRESETS = {
  node: { name: 'Mesh node', parts: P('pico', 'ws_lora_915', 'oled', 'button', 'lipo_600', 'lead_ipex_sma', 'ant_915', 'box_jay', 'jumpers', 'usb'), stack: true, wires: [...oledWires(), ['button', 'A', 'pico', 'GP17'], ['button', 'B', 'pico', 'GND#23']], set: { tx: 11, duty: 1 } },
  wrong: { name: 'Same node, seven mistakes', parts: P('pico', 'ws_lora_868', 'oled', 'button', 'lipo_1100', 'ant_433', 'box_jay', 'jumpers', 'usb'), stack: true, wires: [['oled', 'GND', 'pico', 'GND#38'], ['oled', 'VCC', 'pico', 'VBUS'], ['oled', 'SCL', 'pico', 'GP4'], ['oled', 'SDA', 'pico', 'GP5'], ['button', 'A', 'pico', 'GP16'], ['button', 'B', 'pico', 'GND#23']], set: { tx: 22, duty: 1 } },
  ready: { name: 'Ready-made kit', parts: P('xiao_kit', 'lipo_1100', 'lead_ipex_sma', 'ant_915', 'box_jay'), stack: false, wires: [], set: { tx: 11, duty: 1 } },
};
