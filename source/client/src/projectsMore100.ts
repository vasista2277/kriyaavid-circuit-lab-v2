// 100 MORE projects (20 Std 3-5 + 20 Std 6-8 + 20 Std 9-10 +
// 20 Std 11-12 + 20 mixed/Pi Python) for KRIYAAVID Circuit Lab.
// Catalogue 218 + 100 = 318. Original clean-room code from the
// 50-lane specs in ~/workspace/kriyaavid/space-100more-mentor/.
// was inaccessible (file-not-found / 401) — contents NOT claimed.
// Boss: share it Viewer to the connected account or "Anyone with
// the link" Viewer, then tell Jason; it will be diffed in once.
// Every project: add one part, wire it, check, next part (Mentor),
// then code, Run, see result. Simulated safely, no real network,
// accounts, location or student data. Pi GPIO 3.3V, no analog in
// (MCP3008 ADC). Std 3-12, Bengaluru, kriyaavid@gmail.com.

import { Builder, COMP_META, OLED_DECLS, OLED_SETUP, pinDefs, sensorReadCode, type Comp, type CompType, type Project } from "./circuit";
import { withBenchParts, type Project30 } from "./projects30";

export type ProjectMore = Project30;
type Kind = "analog"|"button"|"servo"|"pwm"|"digital"|"ultra"|"dual"|"i2c"|"motor"|"relay"|"rgb"|"display"
  |"piLedButton"|"piRgb"|"piUltra"|"piPir"|"piI2c"|"piServo"|"piAdc"|"piMotor";
interface Spec { title:string; band:string; kind:Kind; part:string; label:string; unit:string;
  lo:number; hi:number; thr:number; above:boolean; on:string; off:string;
  part2?:string; label2?:string; load?:string; twoButtons?:boolean; pir?:boolean }

interface Bench { b:Builder; ard:Comp; bb:Comp; rail:number }
function bench(): Bench { const b=new Builder(); const {arduino,breadboard}=b.base();
  return {b, ard:arduino, bb:breadboard, rail:3}; }
function rail(t:Bench):number{ t.rail=t.rail>=14?3:t.rail+1; return t.rail; }
function power(t:Bench,c:Comp):void{
  const pins=pinDefs(c.type);
  if(c.type==="potentiometer"||c.type==="slide_potentiometer"||c.type==="trimmer_potentiometer"){
    t.b.wire(t.bb,`+${rail(t)}`,c,"A","#e63946"); t.b.wire(c,"B",t.bb,`-${rail(t)}`,"#111111"); return;
  }
  if(c.type==="camera_module") t.b.wire(t.ard,"3.3V",c,"3V3","#e63946");
  else if(["bme280_env","bmp280","mpu6050","rfid_rc522","nrf24l01_radio","wifi_esp01","apds9960_gesture"].includes(c.type)) t.b.wire(t.ard,"3.3V",c,"VCC","#e63946"); // 3.3V-only chips
  else if(pins.some((p)=>["VCC","VIN","VDD","VS","+5V","+"].includes(p))) t.b.wire(t.bb,`+${rail(t)}`,c,"VCC","#e63946");
  if(pins.includes("GND")||pins.includes("-")||pins.includes("S-GND")) t.b.wire(c,"GND",t.bb,`-${rail(t)}`,"#111111");
}
function sensor(t:Bench,type:CompType,label:string,x:number,z:number,value:number,unit:string,lo:number,hi:number,pin="A0"):Comp{
  const c=t.b.add(type,x,z,{label,value,unit,vmin:lo,vmax:hi});
  const pins=pinDefs(type);
  if(type==="force_sensor_fsr"||type==="flex_sensor"){
    t.b.wire(t.bb,`+${rail(t)}`,c,"A","#e63946"); t.b.wire(c,"B",t.ard,pin,"#ffd60a"); return c;
  }
  if(type==="joystick"){
    power(t,c); t.b.wire(c,"X",t.ard,pin,"#ffd60a"); t.b.wire(c,"Y",t.ard,"A1","#2ec46b");
    t.b.wire(c,"SW",t.ard,"D2","#2d7bff"); return c;
  }
  if(type==="photodiode_sensor"){
    // Turbidity optical model: photodiode A leg to + rail, B leg is
    // the signal the sketch reads (no VCC/OUT silk on a photodiode).
    t.b.wire(t.bb,`+${rail(t)}`,c,"A","#e63946"); t.b.wire(c,"B",t.ard,pin,"#ffd60a"); return c;
  }
  power(t,c);
  // Protocol truth: DHT DATA digital, keypad SCL+SDO, I2C on SDA/SCL.
  if(type==="temp_humidity"||type==="dht11"){
    t.b.wire(c,"DATA",t.ard,pin.startsWith("D")?pin:"D4","#ffd60a"); return c;
  }
  if(type==="keypad"){
    t.b.wire(t.ard,"D12",c,"SCL","#9b5de5"); t.b.wire(c,"SDO",t.ard,"D11","#ffd60a"); return c;
  }
  if(pins.includes("SDA")&&pins.includes("SCL")){
    t.b.wire(t.ard,"A4",c,"SDA","#2d7bff"); t.b.wire(t.ard,"A5",c,"SCL","#9b5de5");
    if(pins.includes("IRQ")) t.b.wire(c,"IRQ",t.ard,"D12","#8d99ae");
    if(pins.includes("INT")) t.b.wire(c,"INT",t.ard,"D12","#8d99ae");
    return c;
  }
  const sig=pins.includes("OUT")?"OUT":pins.includes("AO")?"AO":pins.includes("DO")?"DO":
    pins.includes("DT")?"DT":pins.includes("SIG")?"SIG":"OUT";
  t.b.wire(c,sig,t.ard,pin,"#ffd60a");
  if(type==="current_sensor"){
    // ACS712 IP+/IP- in series with a real load path (battery ->
    // sensor -> load resistor -> common GND), never floating.
    const batt=t.b.add("battery",x+0.9,z-0.9,{label:"Load Battery Pack (separate)"});
    const load=t.b.add("resistor",x+0.9,z+0.2,{resistance:10,label:"Monitored Load 10Ω"});
    t.b.wire(batt,"+",c,"IP+","#e63946"); t.b.wire(c,"IP-",load,"A","#f4a261");
    t.b.wire(load,"B",t.bb,`-${rail(t)}`,"#111111"); t.b.wire(batt,"-",t.bb,`-${rail(t)}`,"#111111");
  }
  if(type==="rotary_encoder"){
    // Quadrature pair: CLK + DT both wired, SW press to D2.
    t.b.wire(c,"CLK",t.ard,"D3","#2ec46b"); t.b.wire(c,"SW",t.ard,"D2","#2d7bff");
  }
  for(const extra of ["SCK","Y","SW"]){
    if(type==="rotary_encoder"&&extra==="SW") continue;
    if(extra!==sig&&pins.includes(extra)) t.b.wire(c,extra,t.ard,extra==="Y"?"A1":extra==="SW"?"D2":"D12","#8d99ae");
  }
  return c;
}
function i2cPart(t:Bench,type:CompType,label:string,x:number,z:number,value=700,unit="%",lo=0,hi=100):Comp{
  const isDisplay=COMP_META[type].kind==="display";
  const c=t.b.add(type,x,z,isDisplay?{label}:{label,value,unit,vmin:lo,vmax:hi}); power(t,c);
  t.b.wire(t.ard,"A4",c,"SDA","#2d7bff"); t.b.wire(t.ard,"A5",c,"SCL","#9b5de5");
  if(pinDefs(type).includes("INT")) t.b.wire(c,"INT",t.ard,"D12","#8d99ae");
  // DAC analog OUT goes back to A0 so the sketch can measure it.
  if(type==="dac_mcp4725") t.b.wire(c,"OUT",t.ard,"A0","#ffd60a");
  return c;
}
function led(t:Bench,pin:string,color:string,x:number,z:number,label:string):Comp{
  return t.b.ledCircuit(t.ard,t.bb,pin,x,z,color,rail(t),label);
}
function buzzer(t:Bench,pin="D8",x=4.15,z=1.6):Comp{
  const c=t.b.add("buzzer",x,z,{label:"Buzzer"});
  t.b.wire(t.ard,pin,c,"+","#2ec46b"); t.b.wire(c,"-",t.bb,`-${rail(t)}`,"#111111"); return c;
}
function servo(t:Bench,pin:string,x:number,z:number,label:string):Comp{
  const c=t.b.add("servo",x,z,{label,angle:0});
  t.b.wire(t.ard,pin,c,"SIG","#ffd60a"); power(t,c); return c;
}
function button(t:Bench,pin:string,x:number,z:number,label:string):Comp{
  const c=t.b.add("pushbutton",x,z,{label});
  t.b.wire(t.ard,pin,c,"A","#2d7bff"); t.b.wire(c,"B",t.bb,`-${rail(t)}`,"#111111"); return c;
}
function pot(t:Bench,pin:string,x:number,z:number,label:string,value=760):Comp{
  const c=t.b.add("potentiometer",x,z,{label,value}); power(t,c);
  t.b.wire(c,"OUT",t.ard,pin,"#ffd60a"); return c;
}
function ultra(t:Bench,x=3.0,z=-2.0,distance=18):Comp{
  const c=t.b.add("ultrasonic_hcsr04",x,z,{label:"Ultrasonic Sensor",distance}); power(t,c);
  t.b.wire(t.ard,"D7",c,"TRIG","#ffd60a"); t.b.wire(c,"ECHO",t.ard,"D6","#2ec46b"); return c;
}
function drivers(t:Bench):void{
  const drv=t.b.add("motor_driver",2.55,0.55,{label:"Motor Driver"});
  t.b.wire(t.ard,"D9",drv,"IN1","#ffd60a"); t.b.wire(t.ard,"D7",drv,"IN2","#f4a261");
  t.b.wire(t.ard,"D10",drv,"IN3","#2ec46b"); t.b.wire(t.ard,"D8",drv,"IN4","#2d7bff");
  const bat=t.b.add("battery",2.55,1.95,{label:"Motor Battery Pack (separate)"});
  t.b.wire(bat,"+",drv,"VCC","#e63946"); t.b.wire(drv,"GND",t.bb,`-${rail(t)}`,"#111111");
  t.b.wire(bat,"-",t.bb,`-${rail(t)}`,"#111111");
  const l=t.b.add("dc_motor",4.15,0.75,{label:"Left Motor"});
  t.b.wire(drv,"OUT1",l,"+","#f4a261"); t.b.wire(l,"-",drv,"OUT2","#111111");
  const r=t.b.add("dc_motor",4.15,1.95,{label:"Right Motor"});
  t.b.wire(drv,"OUT3",r,"+","#f4a261"); t.b.wire(r,"-",drv,"OUT4","#111111");
}
function relayLoad(t:Bench,label:string,load?:string):void{
  const relay=t.b.add("relay",3.05,0.75,{label:"Relay Module",variant:"5V coil"});
  t.b.wire(t.ard,"D8",relay,"SIG","#ffd60a"); power(t,relay);
  if(load==="pump"||load==="dosing"){
    const bat=t.b.add("battery",3.05,1.95,{label:"Pump Battery Pack (separate)"});
    t.b.wire(bat,"+",relay,"COM","#e63946"); t.b.wire(bat,"-",t.bb,`-${rail(t)}`,"#111111");
    // Real load through the relay contacts: NO -> pump +, pump - -> GND.
    const pump=t.b.add(load==="dosing"?"peristaltic_pump":"water_pump",4.4,1.35,
      {label:load==="dosing"?"Dosing Pump":"Water Pump"});
    t.b.wire(relay,"NO",pump,"+","#f4a261");
    t.b.wire(pump,"-",t.bb,`-${rail(t)}`,"#111111");
    led(t,"D9","red",4.15,-1.4,"Alarm LED");
    return;
  }
  t.b.wire(t.bb,`+${rail(t)}`,relay,"COM","#e63946");
  const lamp=t.b.add("led",4.4,1.35,{color:"white",label});
  const res=t.b.add("resistor",3.45,1.35,{resistance:220});
  t.b.wire(relay,"NO",res,"A","#f4a261"); t.b.wire(res,"B",lamp,"anode","#f4a261");
  t.b.wire(lamp,"cathode",t.bb,`-${rail(t)}`,"#111111");
}
function rgb(t:Bench,label:string):void{
  const c=t.b.add("rgb_led",4.15,-0.6,{label});
  const chans:Array<[string,string,number]>=[["D3","R",-1.9],["D5","G",-0.6],["D6","B",0.7]];
  for(const [pin,chan,z] of chans){
    const res=t.b.add("resistor",2.8,z,{resistance:220});
    t.b.wire(t.ard,pin,res,"A","#ffd60a"); t.b.wire(res,"B",c,chan,"#f4a261");
  }
  t.b.wire(c,"GND",t.bb,`-${rail(t)}`,"#111111");
}
const head=(s:Spec)=>`// ${s.title} - KRIYAAVID (${s.band.replace("–","-")}) simulated safely\n`;
function finish(t:Bench,s:Spec,code:string):Project{
  return t.b.finish(s.title,code,[
    `Goal: ${s.on} / ${s.off}. Add parts one by one with Mentor, wire, check, then Run.`,
    "Press Run, move sliders / tap buttons under the bench, edit code or blocks, Run again. Disconnect = UNKNOWN/STALE, never a fake reading.",
  ]);
}
function analogCode(s:Spec,extra=""):string{
  const cond=s.above?`value >= ${s.thr}`:`value < ${s.thr}`;
  const read=sensorReadCode((s.part||"ldr") as CompType,"A0",s.lo,s.hi);
  return `${head(s)}${read.decls?read.decls+"\n":""}int lastValue = -9999;
void setup() { pinMode(9, OUTPUT); ${read.setup?read.setup+"\n  ":""}Serial.begin(9600); Serial.println("${s.title} ready - normal now, slide the ${s.label} ${s.above?"up":"down"} past ${s.thr} ${s.unit}"); }
void loop() {
  int value = ${read.expr};
  bool known = value > -900;
  bool active = known && (${cond});
  digitalWrite(9, active ? HIGH : LOW);
${extra}  if (value != lastValue) {
    lastValue = value;
    if (!known) Serial.println("${s.label}: UNKNOWN - check wiring/power");
    else { Serial.print("${s.label}: "); Serial.print(value); Serial.print(" ${s.unit}"); Serial.println(active ? " - ${s.on}" : " - ${s.off}"); }
  }
  delay(450);
}
`;
}
function buildArduino(s:Spec):Project{
  const t=bench(); const part=(s.part||"ldr") as CompType;
  // Default visible truth: normal state first, slide to trigger.
  const startQ=s.above?s.lo+(s.thr-s.lo)*0.35:s.hi-(s.hi-s.thr)*0.35;
  const startVal=Math.max(0,Math.min(1023,Math.round(((startQ-s.lo)/Math.max(1,s.hi-s.lo))*1023)));
  const read=sensorReadCode(part,"A0",s.lo,s.hi);
  const decls=read.decls?read.decls+"\n":"";
  const setupExtra=read.setup?read.setup+"\n  ":"";
  switch(s.kind){
    case "button": {
      if(s.twoButtons){
        button(t,"D2",2.95,-2.0,"Button A"); button(t,"D3",2.95,-0.9,"Button B");
        led(t,"D9","green",4.15,0.35,"Clubhouse LED"); buzzer(t,"D8",4.15,1.55);
        return finish(t,s,`${head(s)}int step = 0;
bool wasA = false;
bool wasB = false;
void setup() { pinMode(2, INPUT_PULLUP); pinMode(3, INPUT_PULLUP); pinMode(9, OUTPUT); Serial.begin(9600); Serial.println("${s.title} ready - secret code: A then B then A"); }
void loop() {
  bool a = digitalRead(2) == LOW;
  bool b = digitalRead(3) == LOW;
  if (a && !wasA) {
    if (step == 0 || step == 2) { step++; tone(8, 880); delay(120); noTone(8); Serial.print("Code step "); Serial.println(step); }
    else { step = 0; Serial.println("Wrong button - code reset"); }
  }
  if (b && !wasB) {
    if (step == 1) { step++; tone(8, 988); delay(120); noTone(8); Serial.print("Code step "); Serial.println(step); }
    else { step = 0; Serial.println("Wrong button - code reset"); }
  }
  wasA = a; wasB = b;
  bool open = step >= 3;
  digitalWrite(9, open ? HIGH : LOW);
  if (open) { Serial.println("${s.on}"); step = 0; delay(900); }
  delay(60);
}
`);
      }
      button(t,"D2",2.95,-1.8,s.label); led(t,"D9","green",4.15,-0.5,"LED"); buzzer(t,"D8",4.15,1.1);
      return finish(t,s,`${head(s)}int count = 0;
bool wasPressed = false;
void setup() { pinMode(2, INPUT_PULLUP); pinMode(9, OUTPUT); Serial.begin(9600); Serial.println("${s.title} ready - tap the button"); }
void loop() {
  bool pressed = digitalRead(2) == LOW;
  if (pressed && !wasPressed) {
    count++;
    digitalWrite(9, HIGH); tone(8, 1046); delay(160); noTone(8); digitalWrite(9, LOW);
    Serial.print("${s.unit}: "); Serial.println(count);
    Serial.println(count >= ${Math.max(1,s.thr)} ? "${s.on}" : "${s.off}");
  }
  wasPressed = pressed;
  delay(60);
}
`);
    }
    case "digital": {
      sensor(t,part,s.label,2.95,-2.0,120,s.unit,0,100,part==="sound_sensor"?"A2":"D2");
      led(t,"D9","red",4.15,0.35,"Alert LED"); buzzer(t,"D8",4.15,1.55);
      const activeLow=part==="ir_sensor"||part==="hall_sensor"||part==="ir_receiver";
      if(part==="sound_sensor"){
        return finish(t,s,`${head(s)}bool wasLoud = false;
void setup() { pinMode(9, OUTPUT); Serial.begin(9600); Serial.println("${s.title} ready - quiet now, slide Sound up"); }
void loop() {
  int level = map(analogRead(A2), 0, 1023, 0, 100);
  bool loud = level >= 65;
  digitalWrite(9, loud ? HIGH : LOW);
  if (loud) { tone(8, 880); } else { noTone(8); }
  if (loud != wasLoud) { wasLoud = loud; Serial.println(loud ? "${s.on}" : "${s.off}"); }
  delay(120);
}
`);
      }
      return finish(t,s,`${head(s)}bool wasActive = false;
void setup() { pinMode(2, INPUT); pinMode(9, OUTPUT); Serial.begin(9600); Serial.println("${s.title} ready - quiet now, slide the ${s.label} up"); }
void loop() {
  bool active = digitalRead(2) == ${activeLow?"LOW":"HIGH"};
  digitalWrite(9, active ? HIGH : LOW);
  if (active) { tone(8, 880); } else { noTone(8); }
  if (active != wasActive) { wasActive = active; Serial.println(active ? "${s.on}" : "${s.off}"); }
  delay(120);
}
`);
    }
    case "servo": {
      if(part==="potentiometer") pot(t,"A0",2.95,-2.0,s.label,560);
      else sensor(t,part,s.label,2.95,-2.0,560,s.unit,s.lo,s.hi,"A0");
      servo(t,"D9",4.15,-0.7,"Servo"); led(t,"D8","green",4.15,0.95,"Status LED");
      const cond=s.above?`value >= ${s.thr}`:`value < ${s.thr}`;
      return finish(t,s,`${head(s)}${decls}#include <Servo.h>
Servo arm;
int lastValue = -9999;
void setup() { arm.attach(9); pinMode(8, OUTPUT); ${setupExtra}Serial.begin(9600); Serial.println("${s.title} ready - slide the ${s.label}"); }
void loop() {
  int value = ${read.expr};
  bool known = value > -900;
  int angle = known ? map(constrain(value, ${s.lo}, ${s.hi}), ${s.lo}, ${s.hi}, 10, 170) : 10;
  arm.write(angle);
  bool active = known && (${cond});
  digitalWrite(8, active ? HIGH : LOW);
  if (value != lastValue) {
    lastValue = value;
    if (!known) Serial.println("${s.label}: UNKNOWN - servo held safe");
    else { Serial.print("${s.label} "); Serial.print(value); Serial.print(" ${s.unit} Servo "); Serial.print(angle); Serial.println(active ? " deg - ${s.on}" : " deg - ${s.off}"); }
  }
  delay(400);
}
`);
    }
    case "pwm": {
      if(part==="potentiometer") pot(t,"A0",2.95,-2.0,s.label,560);
      else sensor(t,part,s.label,2.95,-2.0,560,s.unit,s.lo,s.hi,"A0");
      if(s.pir){
        sensor(t,"pir_sensor","PIR Occupancy Sensor",2.95,-0.8,120,"%",0,100,"D2");
        led(t,"D9","white",4.15,0.2,"Lamp LED"); buzzer(t,"D8",4.15,1.55);
        return finish(t,s,`${head(s)}${decls}int lastValue = -9999;
void setup() { pinMode(9, OUTPUT); pinMode(8, OUTPUT); pinMode(2, INPUT); ${setupExtra}Serial.begin(9600); Serial.println("${s.title} ready - empty desk now, slide PIR up + light down"); }
void loop() {
  int value = ${read.expr};
  bool known = value > -900;
  bool occupied = digitalRead(2) == HIGH;
  int pwm = known && occupied ? map(constrain(value, ${s.lo}, ${s.hi}), ${s.lo}, ${s.hi}, 255, 30) : 0;
  analogWrite(9, pwm);
  if (occupied && known && value < ${s.thr}) { tone(8, 660); } else { noTone(8); }
  if (value != lastValue) {
    lastValue = value;
    Serial.print("${s.label} "); Serial.print(value); Serial.print(" ${s.unit} occupied="); Serial.print(occupied ? "yes" : "no");
    Serial.print(" PWM "); Serial.print(pwm);
    Serial.println(occupied ? " - ${s.on}" : " - ${s.off}");
  }
  delay(400);
}
`);
      }
      led(t,"D9","white",4.15,0.2,"Lamp LED"); buzzer(t,"D8",4.15,1.55);
      const cond=s.above?`value >= ${s.thr}`:`value < ${s.thr}`;
      return finish(t,s,`${head(s)}${decls}int lastValue = -9999;
void setup() { pinMode(9, OUTPUT); pinMode(8, OUTPUT); ${setupExtra}Serial.begin(9600); Serial.println("${s.title} ready - slide the ${s.label}"); }
void loop() {
  int value = ${read.expr};
  bool known = value > -900;
  int pwm = known ? map(constrain(value, ${s.lo}, ${s.hi}), ${s.lo}, ${s.hi}, 0, 255) : 0;
  analogWrite(9, pwm);
  bool active = known && (${cond});
  if (active) { tone(8, 440 + pwm * 2); } else { noTone(8); }
  if (value != lastValue) {
    lastValue = value;
    if (!known) Serial.println("${s.label}: UNKNOWN - output OFF");
    else { Serial.print("${s.label} "); Serial.print(value); Serial.print(" ${s.unit} PWM "); Serial.print(pwm); Serial.println(pwm >= 128 ? " - ${s.on}" : " - ${s.off}"); }
  }
  delay(350);
}
`);
    }
    case "ultra": {
      ultra(t,2.9,-2.05,90); servo(t,"D9",4.15,-0.55,"Servo");
      led(t,"D8","red",3.0,1.0,"Warning LED"); buzzer(t,"D11",4.15,1.55);
      return finish(t,s,`${head(s)}#include <Servo.h>
Servo arm;
int lastDistance = -9999;
void setup() { arm.attach(9); arm.write(0); pinMode(7, OUTPUT); pinMode(6, INPUT); pinMode(8, OUTPUT); Serial.begin(9600); Serial.println("${s.title} ready - clear now, slide distance below ${s.thr} cm"); }
void loop() {
  digitalWrite(7, LOW); delayMicroseconds(2);
  digitalWrite(7, HIGH); delayMicroseconds(10);
  digitalWrite(7, LOW);
  long duration = pulseIn(6, HIGH, 30000);
  bool known = duration > 0;
  int distance = known ? duration * 0.034 / 2 : -1;
  if (!known) {
    arm.write(0); digitalWrite(8, HIGH); noTone(11);
    if (lastDistance != -1) { lastDistance = -1; Serial.println("Distance UNKNOWN - hold, never assume clear or FREE"); }
    delay(300);
    return;
  }
  bool near = distance < ${s.thr};
  arm.write(near ? 90 : 10);
  digitalWrite(8, near ? HIGH : LOW);
  if (near) { tone(11, 988); } else { noTone(11); }
  if (distance != lastDistance) {
    lastDistance = distance;
    Serial.print("Distance "); Serial.print(distance); Serial.print(" cm - ");
    Serial.println(near ? "${s.on}" : "${s.off}");
  }
  delay(300);
}
`);
    }
    case "dual": {
      sensor(t,part,s.label,2.7,-2.1,620,s.unit,s.lo,s.hi,"A0");
      sensor(t,(s.part2||part) as CompType,s.label2||`Second ${s.label}`,2.7,-0.7,380,s.unit,s.lo,s.hi,"A1");
      i2cPart(t,"oled_ssd1306","OLED Display",4.15,0.5); led(t,"D9","amber",4.15,1.6,"Status LED");
      const cond=s.above?`value >= ${s.thr}`:`value < ${s.thr}`;
      const read2=sensorReadCode((s.part2||part) as CompType,"A1",s.lo,s.hi);
      return finish(t,s,`${head(s)}${decls}${OLED_DECLS}
int lastValue = -9999;
void setup() { pinMode(9, OUTPUT); ${setupExtra}${OLED_SETUP}
  Serial.begin(9600); Serial.println("${s.title} ready - two sensors, slide both"); }
void loop() {
  int value = ${read.expr};
  int second = ${read2.expr};
  bool known = value > -900 && second > -900;
  int average = known ? (value + second) / 2 : -999;
  bool active = known && (${cond});
  digitalWrite(9, active ? HIGH : LOW);
  display.clearDisplay(); display.setCursor(0, 0);
  if (!known) { display.println("${s.label}: UNKNOWN"); }
  else {
    display.print("${s.label} "); display.println(value);
    display.print("${s.label2||"Second"} "); display.println(second);
    display.println(active ? "${s.on}" : "${s.off}");
  }
  display.display();
  if (value != lastValue) {
    lastValue = value;
    if (!known) Serial.println("${s.label}: UNKNOWN - check wiring/power");
    else { Serial.print("${s.label} "); Serial.print(value); Serial.print(" ${s.unit} second="); Serial.print(second); Serial.print(" average="); Serial.print(average); Serial.println(active ? " - ${s.on}" : " - ${s.off}"); }
  }
  delay(500);
}
`);
    }
    case "i2c": {
      i2cPart(t,part,s.label,2.95,-2.0,startVal,s.unit,s.lo,s.hi);
      i2cPart(t,"oled_ssd1306","OLED Display",4.05,-0.55); led(t,"D9","blue",4.15,1.05,"Status LED");
      const cond=s.above?`value >= ${s.thr}`:`value < ${s.thr}`;
      return finish(t,s,`${head(s)}${decls}${OLED_DECLS}
int lastValue = -9999;
void setup() { pinMode(9, OUTPUT); ${setupExtra}${OLED_SETUP}
  Serial.begin(9600); Serial.println("${s.title} ready - I2C SDA A4 SCL A5, normal now, slide the ${s.label}"); }
void loop() {
  int value = ${read.expr};
  bool known = value > -900;
  bool active = known && (${cond});
  digitalWrite(9, active ? HIGH : LOW);
  display.clearDisplay(); display.setCursor(0, 0);
  if (!known) { display.println("${s.label}: UNKNOWN"); display.println("bus not answering"); }
  else {
    display.print("${s.label} "); display.print(value); display.println(" ${s.unit}");
    display.println(active ? "${s.on}" : "${s.off}");
  }
  display.display();
  if (value != lastValue) {
    lastValue = value;
    if (!known) Serial.println("${s.label}: UNKNOWN - I2C bus not answering");
    else { Serial.print("${s.label} "); Serial.print(value); Serial.print(" ${s.unit}"); Serial.println(active ? " - ${s.on}" : " - ${s.off}"); }
  }
  delay(550);
}
`);
    }
    case "motor": {
      sensor(t,part,s.label,2.7,-2.1,startVal,s.unit,s.lo,s.hi,"A0"); drivers(t);
      led(t,"D11","red",4.15,-1.4,/correct/i.test(s.on)?"Correcting LED":"Stop LED");
      const cond=s.above?`value >= ${s.thr}`:`value < ${s.thr}`;
      if(/correct/i.test(s.on)){
        return finish(t,s,`${head(s)}${decls}int lastValue = -9999;
void setup() { pinMode(9, OUTPUT); pinMode(7, OUTPUT); pinMode(10, OUTPUT); pinMode(8, OUTPUT); pinMode(11, OUTPUT); ${setupExtra}Serial.begin(9600); Serial.println("${s.title} ready - straight now, slide the ${s.label} to correct"); }
void loop() {
  int value = ${read.expr};
  bool known = value > -900;
  bool correcting = known && (${cond});
  int leftPwm = !known ? 0 : correcting ? 90 : 150;
  int rightPwm = !known ? 0 : correcting ? 200 : 150;
  analogWrite(9, leftPwm); digitalWrite(7, LOW);
  analogWrite(10, rightPwm); digitalWrite(8, LOW);
  digitalWrite(11, correcting ? HIGH : LOW);
  if (value != lastValue) {
    lastValue = value;
    if (!known) Serial.println("${s.label}: UNKNOWN - motors STOP");
    else { Serial.print("${s.label} "); Serial.print(value); Serial.print(" ${s.unit} left PWM="); Serial.print(leftPwm); Serial.print(" right PWM="); Serial.print(rightPwm); Serial.println(correcting ? " - ${s.on}" : " - ${s.off}"); }
  }
  delay(450);
}
`);
      }
      return finish(t,s,`${head(s)}${decls}int lastValue = -9999;
void setup() { pinMode(9, OUTPUT); pinMode(7, OUTPUT); pinMode(10, OUTPUT); pinMode(8, OUTPUT); pinMode(11, OUTPUT); ${setupExtra}Serial.begin(9600); Serial.println("${s.title} ready - driving now, slide the ${s.label} to stop"); }
void loop() {
  int value = ${read.expr};
  bool known = value > -900;
  bool stopNow = !known || (${cond});
  analogWrite(9, stopNow ? 0 : 150); digitalWrite(7, LOW);
  analogWrite(10, stopNow ? 0 : 150); digitalWrite(8, LOW);
  digitalWrite(11, stopNow ? HIGH : LOW);
  if (value != lastValue) {
    lastValue = value;
    if (!known) Serial.println("${s.label}: UNKNOWN - motors STOP");
    else { Serial.print("${s.label} "); Serial.print(value); Serial.print(" ${s.unit} PWM="); Serial.print(stopNow ? 0 : 150); Serial.println(stopNow ? " - ${s.on}" : " - ${s.off}"); }
  }
  delay(450);
}
`);
    }
    case "relay": {
      sensor(t,part,s.label,2.7,-2.1,startVal,s.unit,s.lo,s.hi,"A0"); relayLoad(t,"Load Lamp",s.load);
      if(s.load==="pump"||s.load==="dosing"){
        const safe=s.load==="pump"?`value >= ${s.thr}`:`value >= 6 && value <= 7`;
        return finish(t,s,`${head(s)}${decls}int lastValue = -9999;
void setup() { pinMode(8, OUTPUT); pinMode(9, OUTPUT); digitalWrite(8, LOW); ${setupExtra}Serial.begin(9600); Serial.println("${s.title} ready - relay and pump OFF until safe"); }
void loop() {
  int value = ${read.expr};
  bool known = value > -900;
  bool safe = known && (${safe});
  digitalWrite(8, safe ? HIGH : LOW);
  digitalWrite(9, safe ? LOW : HIGH);
  if (value != lastValue) {
    lastValue = value;
    if (!known) Serial.println("${s.label}: UNKNOWN - relay OFF, pump stopped");
    else { Serial.print("${s.label} "); Serial.print(value); Serial.print(" ${s.unit} relay="); Serial.println(safe ? "ON pump running - ${s.off}" : "OFF pump stopped - ${s.on}"); }
  }
  delay(500);
}
`);
      }
      const cond=s.above?`value >= ${s.thr}`:`value < ${s.thr}`;
      return finish(t,s,`${head(s)}${decls}int lastValue = -9999;
void setup() { pinMode(8, OUTPUT); digitalWrite(8, LOW); ${setupExtra}Serial.begin(9600); Serial.println("${s.title} ready - relay OFF now, slide the ${s.label}"); }
void loop() {
  int value = ${read.expr};
  bool known = value > -900;
  bool active = known && (${cond});
  digitalWrite(8, active ? HIGH : LOW);
  if (value != lastValue) {
    lastValue = value;
    if (!known) Serial.println("${s.label}: UNKNOWN - relay OFF (safe)");
    else { Serial.print("${s.label} "); Serial.print(value); Serial.print(" ${s.unit} relay="); Serial.println(active ? "ON - ${s.on}" : "OFF - ${s.off}"); }
  }
  delay(500);
}
`);
    }
    case "rgb": {
      pot(t,"A0",2.7,-2.1,s.label,560); rgb(t,"RGB LED");
      return finish(t,s,`${head(s)}int lastValue = -1;
void setup() { pinMode(3, OUTPUT); pinMode(5, OUTPUT); pinMode(6, OUTPUT); Serial.begin(9600); Serial.println("${s.title} ready - turn the ${s.label}"); }
void loop() {
  int value = map(analogRead(A0), 0, 1023, 0, 255);
  analogWrite(3, value); analogWrite(5, 255 - value); analogWrite(6, value / 2);
  if (value != lastValue) {
    lastValue = value;
    Serial.print("Colour mix R="); Serial.print(value); Serial.print(" G="); Serial.print(255 - value);
    Serial.println(value >= 128 ? " - ${s.on}" : " - ${s.off}");
  }
  delay(350);
}
`);
    }
    case "display": {
      if(part==="potentiometer") pot(t,"A0",2.95,-2.0,s.label,560);
      else sensor(t,part,s.label,2.95,-2.0,startVal,s.unit,s.lo,s.hi,"A0");
      i2cPart(t,"oled_ssd1306","OLED Display",4.05,-0.55); led(t,"D9","amber",4.15,1.05,"Alert LED");
      const cond=s.above?`value >= ${s.thr}`:`value < ${s.thr}`;
      return finish(t,s,`${head(s)}${decls}${OLED_DECLS}
int lastValue = -9999;
void setup() { pinMode(9, OUTPUT); ${setupExtra}${OLED_SETUP}
  Serial.begin(9600); Serial.println("${s.title} ready - normal now, slide the ${s.label}"); }
void loop() {
  int value = ${read.expr};
  bool known = value > -900;
  bool active = known && (${cond});
  digitalWrite(9, active ? HIGH : LOW);
  display.clearDisplay(); display.setCursor(0, 0);
  if (!known) { display.println("${s.label}: UNKNOWN"); }
  else {
    display.print("${s.label} "); display.print(value); display.println(" ${s.unit}");
    display.println(active ? "${s.on}" : "${s.off}");
  }
  display.display();
  if (value != lastValue) {
    lastValue = value;
    if (!known) Serial.println("${s.label}: UNKNOWN - check wiring/power");
    else { Serial.print("${s.label} "); Serial.print(value); Serial.print(" ${s.unit}"); Serial.println(active ? " - ${s.on}" : " - ${s.off}"); }
  }
  delay(500);
}
`);
    }
    default: { // analog
      sensor(t,part,s.label,2.95,-2.0,startVal,s.unit,s.lo,s.hi,"A0");
      led(t,"D9","red",4.15,0.35,"Alert LED"); buzzer(t,"D8",4.15,1.55);
      return finish(t,s,analogCode(s,`  if (active) { tone(8, 988); } else { noTone(8); }\n`));
    }
  }
}

// ------------------------------------------------------------ Pi
interface PiBench { b:Builder; pi:Comp; bb:Comp; rail:number }
function piBench(board:"raspberry_pi_4"|"raspberry_pi_5"):PiBench{
  const b=new Builder();
  const pi=b.add(board,-2.55,-1.15,{label:board==="raspberry_pi_5"?"Raspberry Pi 5":"Raspberry Pi 4 Model B",
    variant:board==="raspberry_pi_5"?"8GB RAM":"4GB RAM"});
  const bb=b.add("breadboard",-0.45,1.8,{label:"Breadboard"});
  b.wire(pi,"GND",bb,"-1","#111111"); b.wire(pi,"5V",bb,"+1","#e63946");
  return {b,pi,bb,rail:3};
}
function prail(t:PiBench):number{ t.rail=t.rail>=14?3:t.rail+1; return t.rail; }
function ppower(t:PiBench,c:Comp,volts?:"3.3V"):void{
  // MCP3008 on Pi: VDD+VREF from Pi 3.3V so DOUT is 3.3V logic
  // (5V VDD would drive 5V into GPIO9); AGND+DGND both grounded.
  if(c.type==="mcp3008_adc"){
    t.b.wire(t.pi,"3.3V",c,"VDD","#e63946"); t.b.wire(t.pi,"3.3V",c,"VREF","#e63946");
    t.b.wire(c,"AGND",t.bb,`-${prail(t)}`,"#111111"); t.b.wire(c,"DGND",t.bb,`-${prail(t)}`,"#111111");
    return;
  }
  if(["bme280_env","bmp280","mpu6050","rfid_rc522","nrf24l01_radio","wifi_esp01","apds9960_gesture"].includes(c.type)||c.type==="temp_humidity"||c.type==="dht11"||volts==="3.3V") t.b.wire(t.pi,"3.3V",c,"VCC","#e63946"); // 3.3V domain on Pi
  else t.b.wire(t.bb,`+${prail(t)}`,c,"VCC","#e63946");
  t.b.wire(c,"GND",t.bb,`-${prail(t)}`,"#111111");
}
function pled(t:PiBench,gpio:string,color:string,x:number,z:number,label:string):void{
  t.b.ledCircuit(t.pi,t.bb,gpio,x,z,color,prail(t),label);
}
function pbutton(t:PiBench,gpio:string,x:number,z:number,label:string):void{
  const c=t.b.add("pushbutton",x,z,{label});
  t.b.wire(t.pi,gpio,c,"A","#2d7bff"); t.b.wire(c,"B",t.bb,`-${prail(t)}`,"#111111");
}
function pbuzzer(t:PiBench,gpio:string,x:number,z:number):void{
  const c=t.b.add("buzzer",x,z,{label:"Buzzer"});
  t.b.wire(t.pi,gpio,c,"+","#2ec46b"); t.b.wire(c,"-",t.bb,`-${prail(t)}`,"#111111");
}
function padc(t:PiBench):Comp{
  const c=t.b.add("mcp3008_adc",2.6,-1.9,{label:"MCP3008 ADC"}); ppower(t,c);
  t.b.wire(t.pi,"GPIO11",c,"CLK","#ffd60a"); t.b.wire(c,"DOUT",t.pi,"GPIO9","#2ec46b");
  t.b.wire(t.pi,"GPIO10",c,"DIN","#2d7bff"); t.b.wire(t.pi,"GPIO8",c,"CS","#9b5de5");
  return c;
}
const phead=(s:Spec)=>`# ${s.title} - KRIYAAVID Pi Python (simulated, 3.3V GPIO, no analog in)\n`;
function pfinish(t:PiBench,s:Spec,code:string):Project{
  return t.b.finish(s.title,code,[
    `Goal: ${s.on} / ${s.off}. GPIO is 3.3V only, never 5V. Pi has NO analog input - use MCP3008.`,
    "Press Run: simulated Linux boots, Python runs on your wired bench. Move sliders / tap buttons.",
  ]);
}
function buildPi(s:Spec,index:number):Project{
  const t=piBench(index%2===0?"raspberry_pi_4":"raspberry_pi_5");
  switch(s.kind){
    case "piRgb": {
      if(s.part==="led_ring_12"){
        pbutton(t,"GPIO27",3.4,-1.6,"Mode Button");
        const ring=t.b.add("led_ring_12",4.15,0.2,{label:"WS2812B Ring 12"});
        ppower(t,ring); t.b.wire(t.pi,"GPIO18",ring,"DIN","#ffd60a");
        return pfinish(t,s,`${phead(s)}from kriyaavid_sim import Ring
from gpiozero import Button
import time

ring = Ring(18)
button = Button(27)
lit = 3
was_pressed = False
print("${s.title} ready - tap button for more lit pixels")
while True:
    pressed = button.is_pressed
    if pressed and not was_pressed:
        lit = lit + 3
        if lit > 12:
            lit = 3
        ring.set(lit)
        print(f"WS2812B ring: {lit}/12 pixels lit - ${s.on}")
    was_pressed = pressed
    time.sleep(0.15)
`);
      }
      pbutton(t,"GPIO27",3.4,-1.6,"Mode Button");
      const rgbC=t.b.add("rgb_led",4.15,0.2,{label:"RGB LED"});
      const chans:Array<[string,string,number]>=[["GPIO17","R",-0.7],["GPIO22","G",0.2],["GPIO23","B",1.1]];
      for(const [gpio,chan,z] of chans){
        const res=t.b.add("resistor",2.9,z,{resistance:220});
        t.b.wire(t.pi,gpio,res,"A","#ffd60a"); t.b.wire(res,"B",rgbC,chan,"#f4a261");
      }
      t.b.wire(rgbC,"GND",t.bb,`-${prail(t)}`,"#111111");
      return pfinish(t,s,`${phead(s)}from gpiozero import PWMLED, Button
import time

red = PWMLED(17)
green = PWMLED(22)
blue = PWMLED(23)
button = Button(27)
mode = 0
was_pressed = False
red.value = 0.8
green.value = 0.1
blue.value = 0.1
print("${s.title} ready - mode 0 red, tap button to change colour")
while True:
    pressed = button.is_pressed
    if pressed and not was_pressed:
        mode = mode + 1
        if mode > 3:
            mode = 0
        if mode == 0:
            red.value = 0.8
            green.value = 0.1
            blue.value = 0.1
            print("Mode 0 RED - ${s.off}")
        elif mode == 1:
            red.value = 0.1
            green.value = 0.8
            blue.value = 0.1
            print("Mode 1 GREEN - ${s.on}")
        elif mode == 2:
            red.value = 0.1
            green.value = 0.2
            blue.value = 0.9
            print("Mode 2 BLUE - ${s.on}")
        else:
            red.value = 0.7
            green.value = 0.5
            blue.value = 0.7
            print("Mode 3 WHITE-ish mix - ${s.on}")
    was_pressed = pressed
    time.sleep(0.15)
`);
    }
    case "piUltra": {
      const c=t.b.add("ultrasonic_hcsr04",3.1,-1.9,{label:"Ultrasonic Sensor",distance:90}); ppower(t,c);
      t.b.wire(t.pi,"GPIO23",c,"TRIG","#ffd60a");
      // ECHO is 5V, Pi GPIO is 3.3V-only: 1k + 2k divider (Arena v4).
      const r1=t.b.add("resistor",3.45,-0.95,{resistance:1000,label:"ECHO Divider 1k"});
      const r2=t.b.add("resistor",4.35,-0.95,{resistance:2000,label:"ECHO Divider 2k"});
      t.b.wire(c,"ECHO",r1,"A","#2ec46b"); t.b.wire(r1,"B",t.pi,"GPIO24","#2ec46b");
      t.b.wire(t.pi,"GPIO24",r2,"A","#8d99ae"); t.b.wire(r2,"B",t.bb,`-${prail(t)}`,"#111111");
      pled(t,"GPIO17","red",4.0,0.1,"Warning LED"); pbuzzer(t,"GPIO22",4.0,1.3);
      if(/dual/i.test(s.title)){
        const c2=t.b.add("ultrasonic_hcsr04",3.1,1.9,{label:"Ultrasonic Sensor 2",distance:120}); ppower(t,c2);
        t.b.wire(t.pi,"GPIO25",c2,"TRIG","#ffd60a");
        const r3=t.b.add("resistor",3.45,1.15,{resistance:1000,label:"ECHO2 Divider 1k"});
        const r4=t.b.add("resistor",4.35,1.15,{resistance:2000,label:"ECHO2 Divider 2k"});
        t.b.wire(c2,"ECHO",r3,"A","#2ec46b"); t.b.wire(r3,"B",t.pi,"GPIO26","#2ec46b");
        t.b.wire(t.pi,"GPIO26",r4,"A","#8d99ae"); t.b.wire(r4,"B",t.bb,`-${prail(t)}`,"#111111");
        return pfinish(t,s,`${phead(s)}from gpiozero import DistanceSensor, LED, Buzzer
import time

gate_a = DistanceSensor(echo=24, trigger=23)
gate_b = DistanceSensor(echo=26, trigger=25)
led = LED(17)
buzzer = Buzzer(22)
count = 0
saw_a = False
was_b = False
last_state = ""
print("${s.title} ready - clear now, slide Gate A near then Gate B near")
while True:
    a = gate_a.distance
    b = gate_b.distance
    if a is None or b is None:
        led.on()
        buzzer.off()
        state = "UNKNOWN"
    elif b * 100 < 80 and saw_a:
        led.on()
        if saw_a and not was_b:
            count = count + 1
            buzzer.on()
            saw_a = False
            state = f"Gate B {b * 100:.0f} cm - counted, total {count}"
        else:
            state = f"Gate B {b * 100:.0f} cm - waiting for A first"
        was_b = True
    elif a * 100 < 80:
        saw_a = True
        led.on()
        buzzer.off()
        state = f"Gate A {a * 100:.0f} cm - person at A, now slide Gate B near"
    elif b * 100 < 80:
        led.on()
        buzzer.off()
        was_b = True
        state = f"Gate B {b * 100:.0f} cm - waiting for A first"
    else:
        led.off()
        buzzer.off()
        was_b = False
        state = f"Gate A {a * 100:.0f} cm, Gate B {b * 100:.0f} cm - clear, total {count}"
    if state != last_state:
        last_state = state
        print(state)
    time.sleep(0.4)
`);
      }
      return pfinish(t,s,`${phead(s)}from gpiozero import DistanceSensor, LED, Buzzer
import time

sensor = DistanceSensor(echo=24, trigger=23)
led = LED(17)
buzzer = Buzzer(22)
last_cm = -999
print("${s.title} ready - clear now, slide distance near. ECHO via 1k/2k divider")
while True:
    metres = sensor.distance
    if metres is None:
        led.on()
        buzzer.off()
        if last_cm != -1:
            last_cm = -1
            print("Distance UNKNOWN - hold, never assume clear")
    else:
        cm = int(metres * 100)
        if cm < ${Math.max(25, Math.min(80, s.thr))}:
            led.on()
            buzzer.on()
            if cm != last_cm:
                last_cm = cm
                print(f"Distance {cm} cm - ${s.on}")
        else:
            led.off()
            buzzer.off()
            if cm != last_cm:
                last_cm = cm
                print(f"Distance {cm} cm - ${s.off}")
    time.sleep(0.4)
`);
    }
    case "piPir": {
      if(s.part==="water_flow_yfs201"){
        const c=t.b.add("water_flow_yfs201",3.1,-1.9,{label:s.label,value:0,unit:"L/min",vmin:0,vmax:30}); ppower(t,c);
        // YF-S201 OUT is open-collector: 10k pull-up to Pi 3.3V.
        const pu=t.b.add("resistor",3.55,-0.95,{resistance:10000,label:"OUT Pull-Up 10k to 3.3V"});
        t.b.wire(t.pi,"3.3V",pu,"A","#e63946"); t.b.wire(pu,"B",c,"OUT","#8d99ae");
        t.b.wire(c,"OUT",t.pi,"GPIO27","#ffd60a");
        pled(t,"GPIO17","green",4.0,0.2,"Flow LED"); pbuzzer(t,"GPIO22",4.0,1.4);
        return pfinish(t,s,`${phead(s)}from kriyaavid_sim import FlowSensor
from gpiozero import LED, Buzzer
import time

flow = FlowSensor(27)
led = LED(17)
buzzer = Buzzer(22)
last_rate = -1
print("${s.title} ready - no flow now, slide flow rate up")
while True:
    rate = flow.litres_per_min
    if rate > 0:
        led.on()
        if rate >= 20:
            buzzer.on()
        else:
            buzzer.off()
    else:
        led.off()
        buzzer.off()
    if rate != last_rate:
        last_rate = rate
        if rate > 0:
            print(f"Flow {rate} L/min, {flow.pulses} pulses/min - ${s.on}")
        else:
            print(f"Flow 0 L/min - ${s.off}")
    time.sleep(0.4)
`);
      }
      const c=t.b.add("pir_sensor",3.1,-1.9,{label:s.label,value:120,unit:"%",vmin:0,vmax:100}); ppower(t,c);
      t.b.wire(c,"OUT",t.pi,"GPIO27","#ffd60a");
      pled(t,"GPIO17","green",4.0,0.2,"Status LED"); pbuzzer(t,"GPIO22",4.0,1.4);
      return pfinish(t,s,`${phead(s)}from gpiozero import MotionSensor, LED, Buzzer
import time

sensor = MotionSensor(27)
led = LED(17)
buzzer = Buzzer(22)
count = 0
was_motion = False
print("Quiet now - slide PIR motion up")
while True:
    motion = sensor.motion_detected
    if motion:
        led.on()
        buzzer.on()
        if not was_motion:
            count = count + 1
            print(f"event,${s.on},{count}")
    else:
        led.off()
        buzzer.off()
        if was_motion:
            print(f"sample,${s.off},{count}")
    was_motion = motion
    time.sleep(0.3)
`);
    }
    case "piI2c": {
      const isDht=s.part==="temp_humidity";
      const isBmp=s.part==="bmp280";
      const c=isDht
        ? t.b.add("temp_humidity",3.1,-1.9,{label:s.label,value:532,value2:562,unit:"degC",vmin:0,vmax:50})
        : isBmp
          ? t.b.add("bmp280",3.1,-1.9,{label:s.label,value:512,unit:"hPa",vmin:990,vmax:1030})
          : t.b.add("bme280_env",3.1,-1.9,{label:s.label,value:512,value2:562,unit:"degC",vmin:15,vmax:40});
      ppower(t,c);
      if(isDht){ t.b.wire(c,"DATA",t.pi,"GPIO4","#ffd60a"); }
      else { t.b.wire(t.pi,"GPIO2",c,"SDA","#2d7bff"); t.b.wire(t.pi,"GPIO3",c,"SCL","#9b5de5"); }
      const oled=t.b.add("oled_ssd1306",4.0,0.1,{label:"OLED Display"}); ppower(t,oled);
      t.b.wire(t.pi,"GPIO2",oled,"SDA","#2d7bff"); t.b.wire(t.pi,"GPIO3",oled,"SCL","#9b5de5");
      pled(t,"GPIO17","blue",4.0,1.4,"Log LED");
      const helper=isDht?"DHT22":isBmp?"BMP280":"BME280";
      const oledLine=isBmp
        ? `oled.show(f"Pressure {sensor.pressure} hPa", "${s.on}")`
        : 'oled.show(f"Temp {sensor.temperature} C", f"Hum {sensor.humidity} %")';
      const csv=isBmp
        ? `print(f"{sample},{sensor.pressure} hPa - ${s.on} / ${s.off} (simulated)")`
        : `print(f"{sample},{sensor.temperature},{sensor.humidity} - ${s.on} / ${s.off} (simulated)")`;
      return pfinish(t,s,`${phead(s)}from kriyaavid_sim import ${helper}, OLED
from gpiozero import LED
import time

sensor = ${helper}()
oled = OLED()
led = LED(17)
sample = 0
print("sample,reading - slide the sensor under the bench")
while True:
    sample = sample + 1
    led.toggle()
    ${oledLine}
    ${csv}
    time.sleep(0.8)
`);
    }
    case "piServo": {
      if(s.part==="stepper_motor"){
        pbutton(t,"GPIO27",3.2,-1.7,"Step Button");
        const st=t.b.add("stepper_motor",4.0,0.0,{label:"Stepper 28BYJ-48"}); ppower(t,st);
        t.b.wire(t.pi,"GPIO17",st,"IN1","#ffd60a"); t.b.wire(t.pi,"GPIO22",st,"IN2","#f4a261");
        t.b.wire(t.pi,"GPIO23",st,"IN3","#2ec46b"); t.b.wire(t.pi,"GPIO24",st,"IN4","#2d7bff");
        pled(t,"GPIO18","amber",4.0,1.4,"Status LED");
        return pfinish(t,s,`${phead(s)}from kriyaavid_sim import Stepper
from gpiozero import Button, LED
import time

stepper = Stepper(17, 22, 23, 24)
button = Button(27)
led = LED(18)
steps = 0
was_pressed = False
print("${s.title} ready - holding, tap button to step the turntable")
while True:
    pressed = button.is_pressed
    if pressed and not was_pressed:
        stepper.step(32)
        steps = steps + 32
        led.on()
        print(f"Stepper {steps} steps - ${s.on}")
    if not pressed:
        led.off()
    was_pressed = pressed
    time.sleep(0.15)
`);
      }
      pbutton(t,"GPIO27",3.2,-1.7,"Angle Button");
      const sv=t.b.add("servo",4.0,0.0,{label:"Servo SG90",angle:0});
      t.b.wire(t.pi,"GPIO18",sv,"SIG","#ffd60a"); ppower(t,sv);
      pled(t,"GPIO17","amber",4.0,1.4,"Status LED");
      return pfinish(t,s,`${phead(s)}from gpiozero import AngularServo, Button, LED
import time

servo = AngularServo(18)
button = Button(27)
led = LED(17)
angle = -60
was_pressed = False
servo.angle = angle
print("${s.title} ready - angle -60, tap button to turn")
while True:
    pressed = button.is_pressed
    if pressed and not was_pressed:
        angle = angle + 30
        if angle > 90:
            angle = -60
        servo.angle = angle
        led.on()
        print(f"Servo angle {angle} deg - ${s.on}")
    if not pressed:
        led.off()
    was_pressed = pressed
    time.sleep(0.15)
`);
    }
    case "piMotor": {
      pbutton(t,"GPIO27",3.0,-1.8,"Drive Button");
      const drv=t.b.add("motor_driver",2.9,0.2,{label:"Motor Driver"});
      t.b.wire(t.pi,"GPIO17",drv,"IN1","#ffd60a"); t.b.wire(t.pi,"GPIO22",drv,"IN2","#f4a261");
      t.b.wire(t.pi,"GPIO23",drv,"IN3","#2ec46b"); t.b.wire(t.pi,"GPIO24",drv,"IN4","#2d7bff");
      const motorBat=t.b.add("battery",2.9,1.35,{label:"Motor Battery Pack (separate)"});
      t.b.wire(motorBat,"+",drv,"VCC","#e63946");
      t.b.wire(drv,"GND",t.bb,`-${prail(t)}`,"#111111");
      t.b.wire(motorBat,"-",t.bb,`-${prail(t)}`,"#111111");
      const l=t.b.add("dc_motor",4.3,0.0,{label:"Left Motor"});
      t.b.wire(drv,"OUT1",l,"+","#f4a261"); t.b.wire(l,"-",drv,"OUT2","#111111");
      const r=t.b.add("dc_motor",4.3,1.4,{label:"Right Motor"});
      t.b.wire(drv,"OUT3",r,"+","#f4a261"); t.b.wire(r,"-",drv,"OUT4","#111111");
      return pfinish(t,s,`${phead(s)}from gpiozero import PWMLED, Button
import time

left = PWMLED(17)
right = PWMLED(23)
button = Button(27)
speed = 0
was_pressed = False
print("${s.title} ready - stopped, tap button for speed. Motors on separate battery via H-bridge")
while True:
    pressed = button.is_pressed
    if pressed and not was_pressed:
        speed = speed + 1
        if speed > 10:
            speed = 0
        left.value = speed / 10
        right.value = speed / 10
        print(f"Speed PWM {speed * 10}% - ${s.on}")
    was_pressed = pressed
    time.sleep(0.15)
`);
    }
    case "piAdc": {
      if(/soil/i.test(s.title)){
        const adc=padc(t);
        const c=t.b.add("soil_moisture",4.15,-1.7,{label:s.label,value:620,unit:s.unit,vmin:s.lo,vmax:s.hi}); ppower(t,c);
        t.b.wire(c,"OUT",adc,"CH0","#ffd60a");
        const relay=t.b.add("relay",3.0,0.3,{label:"Relay Module",variant:"5V coil"});
        t.b.wire(t.pi,"GPIO22",relay,"SIG","#ffd60a"); ppower(t,relay);
        const pumpBat=t.b.add("battery",3.0,1.35,{label:"Pump Battery Pack (separate)"});
        t.b.wire(pumpBat,"+",relay,"COM","#e63946");
        const pump=t.b.add("water_pump",4.3,0.9,{label:"Water Pump"});
        t.b.wire(relay,"NO",pump,"+","#f4a261"); t.b.wire(pump,"-",t.bb,`-${prail(t)}`,"#111111");
        t.b.wire(pumpBat,"-",t.bb,`-${prail(t)}`,"#111111");
        pled(t,"GPIO17","red",4.0,1.9,"Dry Alarm LED");
        return pfinish(t,s,`${phead(s)}from gpiozero import MCP3008, LED
import time

adc = MCP3008(channel=0)
relay = LED(22)
alarm = LED(17)
last_value = -1
print("${s.title} ready - moist now, pump OFF. Slide soil down to water")
while True:
    value = (1 - adc.value) * ${s.hi - s.lo} + ${s.lo}
    if value < ${s.thr}:
        relay.on()
        alarm.on()
    else:
        relay.off()
        alarm.off()
    if int(value) != last_value:
        last_value = int(value)
        if value < ${s.thr}:
            print(f"Soil {value:.0f} ${s.unit} - dry, pump ON, ${s.on}")
        else:
            print(f"Soil {value:.0f} ${s.unit} - wet enough, pump OFF, ${s.off}")
    time.sleep(0.5)
`);
      }
      if(/rotary/i.test(s.title)){
        const enc=t.b.add("rotary_encoder",3.0,-1.8,{label:"Rotary Encoder KY-040",value:512,unit:"steps",vmin:0,vmax:20});
        ppower(t,enc);
        t.b.wire(enc,"CLK",t.pi,"GPIO27","#ffd60a"); t.b.wire(enc,"DT",t.pi,"GPIO22","#2ec46b");
        t.b.wire(enc,"SW",t.pi,"GPIO23","#2d7bff");
        const bar=t.b.add("led_bar_graph",4.0,0.3,{label:"LED Bar Graph"});
        const gpios=["GPIO17","GPIO18","GPIO24","GPIO25","GPIO26"];
        gpios.forEach((g,i)=>{
          const res=t.b.add("resistor",2.9,-0.5+i*0.45,{resistance:220});
          t.b.wire(t.pi,g,res,"A","#ffd60a"); t.b.wire(res,"B",bar,`A${i+1}`,"#f4a261");
          t.b.wire(bar,`K${i+1}`,t.bb,`-${prail(t)}`,"#111111");
        });
        return pfinish(t,s,`${phead(s)}from kriyaavid_sim import RotaryEncoder
from gpiozero import LED
import time

encoder = RotaryEncoder(27, 22)
bar1 = LED(17)
bar2 = LED(18)
bar3 = LED(24)
bar4 = LED(25)
bar5 = LED(26)
last_steps = -999
print("${s.title} ready - slide the encoder under the bench")
while True:
    steps = encoder.steps
    lit = int(steps / 4)
    if lit >= 1:
        bar1.on()
    else:
        bar1.off()
    if lit >= 2:
        bar2.on()
    else:
        bar2.off()
    if lit >= 3:
        bar3.on()
    else:
        bar3.off()
    if lit >= 4:
        bar4.on()
    else:
        bar4.off()
    if lit >= 5:
        bar5.on()
    else:
        bar5.off()
    if steps != last_steps:
        last_steps = steps
        print(f"Encoder {steps} steps - LED bar {lit}/5 lit")
    time.sleep(0.4)
`);
      }
      if(/line-sensor array/i.test(s.title)){
        const adc=padc(t);
        const labels=["Line Sensor L","Line Sensor C","Line Sensor R"];
        labels.forEach((label,i)=>{
          const c=t.b.add("tcrt5000_line",4.15,-1.9+i*1.05,{label,value:i===1?860:300,unit:"% line",vmin:0,vmax:100});
          ppower(t,c,"3.3V"); t.b.wire(c,"AO",adc,`CH${i}`,"#ffd60a");
        });
        pled(t,"GPIO17","green",4.0,1.6,"Centre LED");
        return pfinish(t,s,`${phead(s)}from gpiozero import MCP3008, LED
import time

left = MCP3008(channel=0)
centre = MCP3008(channel=1)
right = MCP3008(channel=2)
led = LED(17)
last_centroid = -1
print("${s.title} ready - centred on line, slide sensors")
while True:
    l = left.value * 100
    c = centre.value * 100
    r = right.value * 100
    total = l + c + r
    centroid = (l * 0 + c * 50 + r * 100) / total if total > 0 else 50
    if c >= l and c >= r:
        led.on()
    else:
        led.off()
    if int(centroid) != last_centroid:
        last_centroid = int(centroid)
        print(f"L {l:.0f} C {c:.0f} R {r:.0f} centroid {centroid:.0f}")
    time.sleep(0.5)
`);
      }
      if(/multi-sensor/i.test(s.title)){
        const adc=padc(t);
        const parts:Array<[CompType,string,number,string]>=[["ldr","Light Sensor",700,"%"],["soil_moisture","Soil Sensor",450,"%"],["sound_sensor","Sound Sensor",380,"%"]];
        parts.forEach(([type,label,value,unit],i)=>{
          const c=t.b.add(type,4.15,-1.9+i*1.05,{label,value,unit,vmin:0,vmax:100});
          ppower(t,c,"3.3V"); t.b.wire(c,"OUT",adc,`CH${i}`,"#ffd60a");
        });
        pled(t,"GPIO17","green",4.0,1.6,"Log LED"); pbutton(t,"GPIO27",3.0,1.6,"Marker Button");
        return pfinish(t,s,`${phead(s)}from gpiozero import MCP3008, LED, Button
import time

light = MCP3008(channel=0)
soil = MCP3008(channel=1)
sound = MCP3008(channel=2)
led = LED(17)
button = Button(27)
sample = 0
print("sample,light,soil,sound,event")
while True:
    sample = sample + 1
    led.toggle()
    event = "EVENT marker" if button.is_pressed else "${s.off}"
    print(f"{sample},{light.value * 100:.0f},{(1 - soil.value) * 100:.0f},{sound.value * 100:.0f},{event}")
    time.sleep(0.7)
`);
      }
      const adc=padc(t);
      const part=(s.part||"ldr") as CompType;
      const startQ=s.above?s.lo+(s.thr-s.lo)*0.35:s.hi-(s.hi-s.thr)*0.35;
      const startRaw=Math.max(0,Math.min(1023,Math.round(((startQ-s.lo)/Math.max(1,s.hi-s.lo))*1023)));
      const c=t.b.add(part,4.15,-1.7,{label:s.label,value:startRaw,unit:s.unit,vmin:s.lo,vmax:s.hi}); ppower(t,c,"3.3V");
      const pins=pinDefs(part);
      const sig=pins.includes("AO")?"AO":pins.includes("WIPER")?"WIPER":pins.includes("DATA")?"DATA":"OUT";
      // Analog signal goes to MCP3008 CH0. DIN is SPI data FROM the
      // Pi (GPIO10 MOSI) — wiring the sensor there shorted two
      // drivers together (deep-318 sweep, 7 Pi ADC projects).
      t.b.wire(c,sig,adc,"CH0","#ffd60a");
      pled(t,"GPIO17","green",4.0,0.3,"Status LED"); pbutton(t,"GPIO27",4.0,1.5,"Marker Button");
      const cond=s.above?`value >= ${s.thr}`:`value < ${s.thr}`;
      const invert=["soil_moisture","rain_sensor","flame_smoke","capacitive_soil_v2"].includes(part);
      return pfinish(t,s,`${phead(s)}from gpiozero import MCP3008, LED, Button
import time

adc = MCP3008(channel=0)
led = LED(17)
button = Button(27)
last_value = -9999
was_pressed = False
print("Normal now - Pi has no analog in, MCP3008 reads ${s.label}. Slide it ${s.above?"up":"down"}")
while True:
    value = ${invert?"(1 - adc.value)":"adc.value"} * ${s.hi - s.lo} + ${s.lo}
    if ${cond}:
        led.on()
    else:
        led.off()
    if int(value) != last_value:
        last_value = int(value)
        if ${cond}:
            print(f"{value:.0f} ${s.unit} - ${s.on}")
        else:
            print(f"{value:.0f} ${s.unit} - ${s.off}")
    pressed = button.is_pressed
    if pressed and not was_pressed:
        print(f"{value:.0f} ${s.unit},EVENT marker")
    was_pressed = pressed
    time.sleep(0.4)
`);
    }
    default: { // piLedButton
      if(s.part==="keypad_4x4"){
        const kp=t.b.add("keypad_4x4",3.0,-1.8,{label:"Keypad 4x4",value:0,unit:"key",vmin:0,vmax:15});
        ["R1","R2","R3","R4"].forEach((pin,i)=>t.b.wire(t.pi,["GPIO17","GPIO22","GPIO23","GPIO24"][i] as string,kp,pin,"#ffd60a"));
        ["C1","C2","C3","C4"].forEach((pin,i)=>t.b.wire(kp,pin,t.pi,["GPIO25","GPIO26","GPIO27","GPIO18"][i] as string,"#2ec46b"));
        const relay=t.b.add("relay",3.0,0.3,{label:"Relay Module",variant:"5V coil"});
        t.b.wire(t.pi,"GPIO12",relay,"SIG","#ffd60a"); ppower(t,relay);
        t.b.wire(t.bb,`+${prail(t)}`,relay,"COM","#e63946");
        const lamp=t.b.add("led",4.4,0.9,{color:"white",label:"Lock Lamp"});
        const res=t.b.add("resistor",3.6,0.9,{resistance:220});
        t.b.wire(relay,"NO",res,"A","#f4a261"); t.b.wire(res,"B",lamp,"anode","#f4a261");
        t.b.wire(lamp,"cathode",t.bb,`-${prail(t)}`,"#111111");
        pbuzzer(t,"GPIO13",4.3,-1.2);
        return pfinish(t,s,`${phead(s)}from kriyaavid_sim import Keypad
from gpiozero import LED, Buzzer
import time

keypad = Keypad()
relay = LED(12)
buzzer = Buzzer(13)
last_key = -1
print("${s.title} ready - LOCKED, slide keypad to key 9, the PIN digit")
while True:
    key = keypad.key
    if key == 9:
        relay.on()
        buzzer.off()
    else:
        relay.off()
        buzzer.off()
    if key != last_key:
        last_key = key
        if key == 9:
            print(f"Key {key} - PIN correct, relay ON, ${s.on}")
        elif key != 0:
            buzzer.on()
            print(f"Key {key} - wrong, locked, relay OFF, ${s.off}")
            buzzer.off()
    time.sleep(0.3)
`);
      }
      pled(t,"GPIO17","green",3.6,-1.2,"GPIO17 LED");
      pled(t,"GPIO22","red",3.6,0.1,"GPIO22 LED");
      pbutton(t,"GPIO27",3.6,1.3,"Button GPIO27"); pbuzzer(t,"GPIO23",4.3,-1.2);
      return pfinish(t,s,`${phead(s)}from gpiozero import LED, Button, Buzzer
import time

led = LED(17)
red = LED(22)
button = Button(27)
buzzer = Buzzer(23)
count = 0
was_pressed = False
red.on()
print("${s.title} ready - press GPIO27 button, 3.3V logic")
while True:
    pressed = button.is_pressed
    if pressed and not was_pressed:
        count = count + 1
        led.on()
        red.off()
        buzzer.on()
        print(f"Count {count} - ${s.on}")
    if not pressed:
        led.off()
        red.on()
        buzzer.off()
    was_pressed = pressed
    time.sleep(0.7)
`);
    }
  }
}

function partsOf(s:Spec):string[]{
  const isPi=s.kind.startsWith("pi");
  const base=isPi?["Raspberry Pi 4/5","Breadboard"]:["Controller Board","Breadboard"];
  const name=s.part?COMP_META[s.part as CompType].name:s.label;
  switch(s.kind){
    case "button": case "piLedButton": return [...base,"Pushbutton","LED","220Ω Resistor","Buzzer"];
    case "ultra": case "piUltra": return [...base,"Ultrasonic HC-SR04","Servo/LED","220Ω Resistor","Buzzer"];
    case "servo": case "piServo": return [...base,name,"Servo SG90","LED","220Ω Resistor"];
    case "rgb": case "piRgb": return [...base,"RGB LED","3× 220Ω Resistors","Knob/Button"];
    case "motor": case "piMotor": return [...base,name,"Motor Driver","2× DC Motor"];
    case "relay": return [...base,name,"Relay Module","LED Lamp","220Ω Resistor"];
    case "piAdc": return [...base,"MCP3008 ADC",name,"LED","220Ω Resistor","Pushbutton"];
    case "piI2c": return [...base,name,"OLED","LED","220Ω Resistor"];
    case "i2c": case "display": case "dual": return [...base,name,"OLED","LED","220Ω Resistor"];
    default: return [...base,name,"LED","220Ω Resistor","Buzzer"];
  }
}
function wiringOf(s:Spec):string[]{
  const isPi=s.kind.startsWith("pi");
  if(isPi) return [
    `${s.label} wired as labelled; Pi GPIO 3.3V only, never 5V into GPIO.`,
    s.kind==="piAdc"?"Analog sensor signal → MCP3008 CH0 (Pi has NO analog input); ADC SPI CLK/DOUT/DIN/CS → GPIO11/9/10/8.":
    s.kind==="piI2c"?"I2C SDA → GPIO2, SCL → GPIO3, VCC/GND rails.":
    "LEDs through 220Ω to GND; button to GND with gpiozero pull-up model; motors only through driver.",
  ];
  return [
    `${s.label} VCC → 5V rail, GND → GND rail, signal → ${s.kind==="digital"?"D2":s.kind==="button"?"D2 (INPUT_PULLUP)":"A0"}.`,
    "Every LED in series with 220Ω; servo SIG → D9; buzzer → D8/D11; motors/pumps only through driver/relay, OFF at start.",
  ];
}

const SPECS: Spec[] = [
 {
  "title": "Giggling Robot Face",
  "band": "Std 3–5",
  "kind": "button",
  "part": "",
  "label": "Button",
  "unit": "count",
  "lo": 0,
  "hi": 20,
  "thr": 10,
  "above": true,
  "on": "GIGGLE TIME",
  "off": "tap again"
 },
 {
  "title": "Sleepy Owl Night Eyes",
  "band": "Std 3–5",
  "kind": "analog",
  "part": "ldr",
  "label": "Light Sensor",
  "unit": "light",
  "lo": 0,
  "hi": 100,
  "thr": 35,
  "above": false,
  "on": "OWL EYES OPEN - dark",
  "off": "daytime - eyes sleep"
 },
 {
  "title": "Rainbow Xylophone Buttons",
  "band": "Std 3–5",
  "kind": "button",
  "part": "",
  "label": "Button",
  "unit": "note",
  "lo": 0,
  "hi": 8,
  "thr": 4,
  "above": true,
  "on": "RAINBOW NOTE",
  "off": "tap for a note"
 },
 {
  "title": "Magic Wand Sparkle Counter",
  "band": "Std 3–5",
  "kind": "digital",
  "part": "ir_sensor",
  "label": "IR Sensor",
  "unit": "sparkle",
  "lo": 0,
  "hi": 100,
  "thr": 50,
  "above": true,
  "on": "SPARKLE COUNTED",
  "off": "wave the wand"
 },
 {
  "title": "Frog Hop Servo Pond",
  "band": "Std 3–5",
  "kind": "servo",
  "part": "potentiometer",
  "label": "Knob",
  "unit": "hop",
  "lo": 0,
  "hi": 100,
  "thr": 60,
  "above": true,
  "on": "FROG HOPS HIGH",
  "off": "frog rests"
 },
 {
  "title": "Bubble Party Countdown",
  "band": "Std 3–5",
  "kind": "button",
  "part": "",
  "label": "Button",
  "unit": "bubbles",
  "lo": 0,
  "hi": 20,
  "thr": 10,
  "above": true,
  "on": "BUBBLE PARTY",
  "off": "press to start"
 },
 {
  "title": "Whisper-to-Shout Sound Meter",
  "band": "Std 3–5",
  "kind": "pwm",
  "part": "sound_sensor",
  "label": "Sound Sensor",
  "unit": "sound",
  "lo": 0,
  "hi": 100,
  "thr": 70,
  "above": true,
  "on": "SHOUT",
  "off": "whisper"
 },
 {
  "title": "Peekaboo Motion Puppet",
  "band": "Std 3–5",
  "kind": "digital",
  "part": "pir_sensor",
  "label": "Motion Sensor",
  "unit": "motion",
  "lo": 0,
  "hi": 100,
  "thr": 50,
  "above": true,
  "on": "PEEKABOO",
  "off": "hiding"
 },
 {
  "title": "Puddle Splash Detector",
  "band": "Std 3–5",
  "kind": "analog",
  "part": "water_level",
  "label": "Water Sensor",
  "unit": "water",
  "lo": 0,
  "hi": 100,
  "thr": 55,
  "above": true,
  "on": "SPLASH - puddle found",
  "off": "dry path"
 },
 {
  "title": "Warm Hug Thermometer",
  "band": "Std 3–5",
  "kind": "display",
  "part": "temp_humidity",
  "label": "Temperature Sensor",
  "unit": "degC",
  "lo": 15,
  "hi": 40,
  "thr": 30,
  "above": true,
  "on": "WARM HUG",
  "off": "cool hug"
 },
 {
  "title": "Secret Diary Light Alarm",
  "band": "Std 3–5",
  "kind": "analog",
  "part": "ldr",
  "label": "Light Sensor",
  "unit": "light",
  "lo": 0,
  "hi": 100,
  "thr": 65,
  "above": true,
  "on": "DIARY OPENED - alarm",
  "off": "diary safe"
 },
 {
  "title": "Follow-the-Leader Light Chase",
  "band": "Std 3–5",
  "kind": "rgb",
  "part": "potentiometer",
  "label": "Knob",
  "unit": "colour",
  "lo": 0,
  "hi": 100,
  "thr": 50,
  "above": true,
  "on": "CHASE",
  "off": "follow me"
 },
 {
  "title": "Echo Cave Distance Dragon",
  "band": "Std 3–5",
  "kind": "ultra",
  "part": "",
  "label": "Ultrasonic",
  "unit": "cm",
  "lo": 0,
  "hi": 100,
  "thr": 30,
  "above": false,
  "on": "DRAGON NEAR - roar soft",
  "off": "dragon far"
 },
 {
  "title": "Joystick Star Pilot",
  "band": "Std 3–5",
  "kind": "servo",
  "part": "joystick",
  "label": "Joystick",
  "unit": "star",
  "lo": 0,
  "hi": 100,
  "thr": 50,
  "above": true,
  "on": "STAR RIGHT",
  "off": "star left"
 },
 {
  "title": "Two-Button Secret Clubhouse Code",
  "twoButtons": true,
  "band": "Std 3–5",
  "kind": "button",
  "part": "",
  "label": "Button",
  "unit": "code",
  "lo": 0,
  "hi": 9,
  "thr": 5,
  "above": true,
  "on": "CLUBHOUSE OPEN",
  "off": "try the code"
 },
 {
  "title": "Plant Sunshine Score",
  "band": "Std 3–5",
  "kind": "display",
  "part": "ldr",
  "label": "Light Sensor",
  "unit": "sun",
  "lo": 0,
  "hi": 100,
  "thr": 60,
  "above": true,
  "on": "PLANT HAPPY",
  "off": "plant wants sun"
 },
 {
  "title": "Wobbly Jelly Shake Game",
  "band": "Std 3–5",
  "kind": "analog",
  "part": "vibration_sensor_sw420",
  "label": "Shake Sensor",
  "unit": "shake",
  "lo": 0,
  "hi": 100,
  "thr": 60,
  "above": true,
  "on": "JELLY WOBBLES",
  "off": "jelly still"
 },
 {
  "title": "Magnet Fishing Game",
  "band": "Std 3–5",
  "kind": "digital",
  "part": "hall_sensor",
  "label": "Magnet Sensor",
  "unit": "fish",
  "lo": 0,
  "hi": 100,
  "thr": 50,
  "above": true,
  "on": "FISH CAUGHT",
  "off": "cast again"
 },
 {
  "title": "Rainbow Lighthouse Rotator",
  "band": "Std 3–5",
  "kind": "servo",
  "part": "ldr",
  "label": "Light Sensor",
  "unit": "beam",
  "lo": 0,
  "hi": 100,
  "thr": 50,
  "above": true,
  "on": "LIGHTHOUSE TURNS",
  "off": "beam resting"
 },
 {
  "title": "Bedtime Story Page Counter",
  "band": "Std 3–5",
  "kind": "button",
  "part": "",
  "label": "Button",
  "unit": "page",
  "lo": 0,
  "hi": 30,
  "thr": 10,
  "above": true,
  "on": "STORY PAGE TURNED",
  "off": "read the page"
 },
 {
  "title": "Backpack Weight Guard",
  "band": "Std 6–8",
  "kind": "analog",
  "part": "force_sensor_fsr",
  "label": "Force Sensor",
  "unit": "kg",
  "lo": 0,
  "hi": 15,
  "thr": 8,
  "above": true,
  "on": "TOO HEAVY - remove a book",
  "off": "weight OK"
 },
 {
  "title": "Stair Step Glow Sequencer",
  "band": "Std 6–8",
  "kind": "digital",
  "part": "ir_sensor",
  "label": "IR Sensor",
  "unit": "step",
  "lo": 0,
  "hi": 100,
  "thr": 50,
  "above": true,
  "on": "STEP GLOWS",
  "off": "step dark"
 },
 {
  "title": "Window Rain-Close Reminder",
  "band": "Std 6–8",
  "kind": "analog",
  "part": "rain_sensor",
  "label": "Rain Sensor",
  "unit": "rain",
  "lo": 0,
  "hi": 100,
  "thr": 50,
  "above": true,
  "on": "CLOSE THE WINDOW",
  "off": "window can stay open"
 },
 {
  "title": "Study Focus Score Timer",
  "band": "Std 6–8",
  "kind": "button",
  "part": "",
  "label": "Button",
  "unit": "focus",
  "lo": 0,
  "hi": 60,
  "thr": 25,
  "above": true,
  "on": "FOCUS BREAK TIME",
  "off": "keep studying"
 },
 {
  "title": "Sharpener Bin Full Alert",
  "band": "Std 6–8",
  "kind": "ultra",
  "part": "",
  "label": "Ultrasonic",
  "unit": "cm",
  "lo": 0,
  "hi": 100,
  "thr": 15,
  "above": false,
  "on": "BIN FULL - empty it",
  "off": "bin has space"
 },
 {
  "title": "Classroom Air Freshness Reminder",
  "band": "Std 6–8",
  "kind": "display",
  "part": "mq135_air",
  "label": "Air Sensor",
  "unit": "air",
  "lo": 0,
  "hi": 100,
  "thr": 65,
  "above": true,
  "on": "OPEN WINDOWS - stale air",
  "off": "air fresh"
 },
 {
  "title": "Skipping Rope Jump Counter",
  "band": "Std 6–8",
  "kind": "digital",
  "part": "hall_sensor",
  "label": "Magnet Sensor",
  "unit": "jumps",
  "lo": 0,
  "hi": 100,
  "thr": 50,
  "above": true,
  "on": "JUMP COUNTED",
  "off": "keep skipping"
 },
 {
  "title": "Marble Run Finish Timer",
  "band": "Std 6–8",
  "kind": "digital",
  "part": "break_beam_sensor",
  "label": "Beam Sensor",
  "unit": "marble",
  "lo": 0,
  "hi": 100,
  "thr": 50,
  "above": true,
  "on": "MARBLE FINISHED",
  "off": "marble running"
 },
 {
  "title": "Water Bottle Sip Reminder",
  "band": "Std 6–8",
  "kind": "button",
  "part": "",
  "label": "Button",
  "unit": "sips",
  "lo": 0,
  "hi": 20,
  "thr": 8,
  "above": true,
  "on": "GOOD - sip logged",
  "off": "time for a sip"
 },
 {
  "title": "Greenhouse Shade Curtain",
  "band": "Std 6–8",
  "kind": "servo",
  "part": "ldr",
  "label": "Light Sensor",
  "unit": "sun",
  "lo": 0,
  "hi": 100,
  "thr": 70,
  "above": true,
  "on": "SHADE CLOSED - strong sun",
  "off": "shade open"
 },
 {
  "title": "Breathing Pacer Lamp",
  "band": "Std 6–8",
  "kind": "pwm",
  "part": "potentiometer",
  "label": "Knob",
  "unit": "breath",
  "lo": 0,
  "hi": 100,
  "thr": 50,
  "above": true,
  "on": "BREATHE OUT slow",
  "off": "breathe in slow"
 },
 {
  "title": "Shoe Rack Pair Counter",
  "band": "Std 6–8",
  "kind": "ultra",
  "part": "",
  "label": "Ultrasonic",
  "unit": "cm",
  "lo": 0,
  "hi": 100,
  "thr": 25,
  "above": false,
  "on": "SHOES PRESENT",
  "off": "slot empty"
 },
 {
  "title": "Library Return Slot Logger",
  "band": "Std 6–8",
  "kind": "digital",
  "part": "ir_sensor",
  "label": "IR Sensor",
  "unit": "book",
  "lo": 0,
  "hi": 100,
  "thr": 50,
  "above": true,
  "on": "BOOK RETURN LOGGED",
  "off": "waiting for book"
 },
 {
  "title": "Rainwater First-Flush Diverter Model",
  "band": "Std 6–8",
  "kind": "relay",
  "part": "rain_sensor",
  "label": "Rain Sensor",
  "unit": "rain",
  "lo": 0,
  "hi": 100,
  "thr": 55,
  "above": true,
  "on": "DIVERT FIRST FLUSH",
  "off": "collect clean rain"
 },
 {
  "title": "Cycle Bell Pattern Maker",
  "band": "Std 6–8",
  "kind": "button",
  "part": "",
  "label": "Button",
  "unit": "bell",
  "lo": 0,
  "hi": 9,
  "thr": 3,
  "above": true,
  "on": "BELL PATTERN PLAYED",
  "off": "tap the bell"
 },
 {
  "title": "Aquarium Feeder Timer Model",
  "band": "Std 6–8",
  "kind": "servo",
  "part": "potentiometer",
  "label": "Timer Knob",
  "unit": "feed",
  "lo": 0,
  "hi": 100,
  "thr": 70,
  "above": true,
  "on": "FEEDER OPENS - model only",
  "off": "feeder closed"
 },
 {
  "title": "Egg Turner Cradle Model",
  "band": "Std 6–8",
  "kind": "servo",
  "part": "temp_humidity",
  "label": "Temperature Sensor",
  "unit": "degC",
  "lo": 20,
  "hi": 40,
  "thr": 37,
  "above": true,
  "on": "TURN EGGS gently",
  "off": "cradle resting"
 },
 {
  "title": "Solar Panel Dust Alert",
  "part2": "ldr", "label2": "Dust LDR",
  "band": "Std 6–8",
  "kind": "dual",
  "part": "ldr",
  "label": "Light Sensor",
  "unit": "sun",
  "lo": 0,
  "hi": 100,
  "thr": 40,
  "above": false,
  "on": "CLEAN PANEL - low output",
  "off": "panel output OK"
 },
 {
  "title": "Goalkeeper Reaction Wall",
  "band": "Std 6–8",
  "kind": "button",
  "part": "",
  "label": "Button",
  "unit": "save",
  "lo": 0,
  "hi": 9,
  "thr": 5,
  "above": true,
  "on": "SAVE",
  "off": "ready goalkeeper"
 },
 {
  "title": "Tug-of-War Rope Tension Meter",
  "band": "Std 6–8",
  "kind": "display",
  "part": "force_sensor_fsr",
  "label": "Force Sensor",
  "unit": "pull",
  "lo": 0,
  "hi": 100,
  "thr": 75,
  "above": true,
  "on": "MAX PULL - ease off",
  "off": "pull steady"
 },
 {
  "title": "Two-Sensor Fire Escape Sign Logic (Model)",
  "part2": "flame_smoke", "label2": "Smoke Sensor 2",
  "band": "Std 9–10",
  "kind": "dual",
  "part": "flame_smoke",
  "label": "Smoke Sensor",
  "unit": "smoke",
  "lo": 0,
  "hi": 100,
  "thr": 60,
  "above": true,
  "on": "EXIT SIGN ON - model only",
  "off": "sign standby"
 },
 {
  "title": "Adaptive Desk Lamp with Occupancy",
  "pir": true,
  "band": "Std 9–10",
  "kind": "pwm",
  "part": "ldr",
  "label": "Light Sensor",
  "unit": "light",
  "lo": 0,
  "hi": 100,
  "thr": 45,
  "above": false,
  "on": "LAMP BRIGHT - dark desk",
  "off": "lamp dim - daylight"
 },
 {
  "title": "Pump Dry-Run Protector Model",
  "load": "pump",
  "band": "Std 9–10",
  "kind": "relay",
  "part": "water_level",
  "label": "Water Sensor",
  "unit": "water",
  "lo": 0,
  "hi": 100,
  "thr": 25,
  "above": false,
  "on": "PUMP OFF - dry run risk",
  "off": "water present - pump may run"
 },
 {
  "title": "Motor Overheat Cutoff with Lockout",
  "band": "Std 9–10",
  "kind": "motor",
  "part": "temp_humidity",
  "label": "Temperature Sensor",
  "unit": "degC",
  "lo": 20,
  "hi": 90,
  "thr": 70,
  "above": true,
  "on": "MOTOR OFF - overheat lockout",
  "off": "motor cool"
 },
 {
  "title": "Parking Barrier Anti-Tailgate Model",
  "band": "Std 9–10",
  "kind": "ultra",
  "part": "",
  "label": "Ultrasonic",
  "unit": "cm",
  "lo": 0,
  "hi": 100,
  "thr": 30,
  "above": false,
  "on": "BARRIER CLOSED - tailgate",
  "off": "barrier clear"
 },
 {
  "title": "Conveyor Jam Detector",
  "band": "Std 9–10",
  "kind": "digital",
  "part": "ir_sensor",
  "label": "IR Sensor",
  "unit": "jam",
  "lo": 0,
  "hi": 100,
  "thr": 50,
  "above": true,
  "on": "JAM - conveyor stop model",
  "off": "conveyor clear"
 },
 {
  "title": "Hydroponic pH Dosing Interlock Model",
  "load": "dosing",
  "band": "Std 9–10",
  "kind": "relay",
  "part": "soil_moisture",
  "label": "pH Probe Model",
  "unit": "pH",
  "lo": 0,
  "hi": 14,
  "thr": 7,
  "above": true,
  "on": "DOSING LOCKED - check pH",
  "off": "pH in range"
 },
 {
  "title": "Battery Charge Estimator",
  "band": "Std 9–10",
  "kind": "display",
  "part": "potentiometer",
  "label": "Voltage Knob",
  "unit": "pct",
  "lo": 0,
  "hi": 100,
  "thr": 80,
  "above": true,
  "on": "CHARGE HIGH",
  "off": "charging"
 },
 {
  "title": "Solar Charge Controller Model",
  "part2": "ldr", "label2": "Panel LDR",
  "band": "Std 9–10",
  "kind": "dual",
  "part": "ldr",
  "label": "Light Sensor",
  "unit": "sun",
  "lo": 0,
  "hi": 100,
  "thr": 60,
  "above": true,
  "on": "CHARGING from solar model",
  "off": "low solar input"
 },
 {
  "title": "Anemometer with Gust Memory",
  "band": "Std 9–10",
  "kind": "display",
  "part": "wind_speed_sensor",
  "label": "Wind Sensor",
  "unit": "kmh",
  "lo": 0,
  "hi": 80,
  "thr": 45,
  "above": true,
  "on": "GUST remembered",
  "off": "wind calm"
 },
 {
  "title": "Flood Rate-of-Rise Alarm",
  "band": "Std 9–10",
  "kind": "analog",
  "part": "water_level",
  "label": "Water Sensor",
  "unit": "level",
  "lo": 0,
  "hi": 100,
  "thr": 70,
  "above": true,
  "on": "FLOOD RISING FAST",
  "off": "level normal"
 },
 {
  "title": "Machine Vibration Health Monitor",
  "band": "Std 9–10",
  "kind": "analog",
  "part": "vibration_sensor_sw420",
  "label": "Vibration Sensor",
  "unit": "vib",
  "lo": 0,
  "hi": 100,
  "thr": 65,
  "above": true,
  "on": "SERVICE NEEDED - vibration high",
  "off": "machine healthy"
 },
 {
  "title": "Crash-Test Impact Logger",
  "band": "Std 9–10",
  "kind": "display",
  "part": "imu",
  "label": "IMU Sensor",
  "unit": "g",
  "lo": 0,
  "hi": 100,
  "thr": 70,
  "above": true,
  "on": "IMPACT LOGGED",
  "off": "no impact"
 },
 {
  "title": "Escalator Direction Counter",
  "part2": "ir_sensor", "label2": "IR Beam 2",
  "band": "Std 9–10",
  "kind": "dual",
  "part": "ir_sensor",
  "label": "IR Sensor",
  "unit": "people",
  "lo": 0,
  "hi": 100,
  "thr": 50,
  "above": true,
  "on": "PERSON COUNTED",
  "off": "no crossing"
 },
 {
  "title": "Pedestrian Crossing Demand Controller",
  "band": "Std 9–10",
  "kind": "button",
  "part": "",
  "label": "Button",
  "unit": "cross",
  "lo": 0,
  "hi": 9,
  "thr": 1,
  "above": true,
  "on": "CROSSING REQUESTED",
  "off": "traffic flowing"
 },
 {
  "title": "Cold-Storage Excursion Logger",
  "band": "Std 9–10",
  "kind": "display",
  "part": "temp_humidity",
  "label": "Temperature Sensor",
  "unit": "degC",
  "lo": 0,
  "hi": 15,
  "thr": 8,
  "above": true,
  "on": "EXCURSION - too warm",
  "off": "cold chain OK"
 },
 {
  "title": "Turbidity Trend Meter",
  "band": "Std 9–10",
  "kind": "display",
  "part": "photodiode_sensor",
  "label": "Turbidity Optical Sensor (model)",
  "unit": "NTU",
  "lo": 0,
  "hi": 100,
  "thr": 55,
  "above": true,
  "on": "WATER CLOUDY trend up",
  "off": "water clear"
 },
 {
  "title": "Noise Dose Logger",
  "band": "Std 9–10",
  "kind": "analog",
  "part": "sound_sensor",
  "label": "Sound Sensor",
  "unit": "dB",
  "lo": 40,
  "hi": 100,
  "thr": 85,
  "above": true,
  "on": "NOISE DOSE HIGH",
  "off": "noise safe"
 },
 {
  "title": "Servo Gripper Force Limiter",
  "band": "Std 9–10",
  "kind": "servo",
  "part": "force_sensor_fsr",
  "label": "Force Sensor",
  "unit": "grip",
  "lo": 0,
  "hi": 100,
  "thr": 70,
  "above": true,
  "on": "GRIP LIMIT - stop closing",
  "off": "grip safe"
 },
 {
  "title": "Dual-Motor Straight-Line Corrector",
  "band": "Std 9–10",
  "kind": "motor",
  "part": "imu",
  "label": "IMU Sensor",
  "unit": "drift",
  "lo": 0,
  "hi": 100,
  "thr": 55,
  "above": true,
  "on": "CORRECTING drift",
  "off": "driving straight"
 },
 {
  "title": "FFT Vibration Spectrum Analyser",
  "band": "Std 11–12",
  "kind": "display",
  "part": "vibration_sensor_sw420",
  "label": "Vibration Sensor",
  "unit": "Hz",
  "lo": 0,
  "hi": 200,
  "thr": 120,
  "above": true,
  "on": "PEAK BIN high - model FFT",
  "off": "spectrum calm"
 },
 {
  "title": "CRC-16 Serial Packet Link with Error Injection",
  "band": "Std 11–12",
  "kind": "button",
  "part": "",
  "label": "Button",
  "unit": "packet",
  "lo": 0,
  "hi": 99,
  "thr": 50,
  "above": true,
  "on": "CRC OK packet accepted",
  "off": "CRC mismatch rejected"
 },
 {
  "title": "Finite-State Washing-Machine Controller (Model)",
  "band": "Std 11–12",
  "kind": "button",
  "part": "",
  "label": "Button",
  "unit": "state",
  "lo": 0,
  "hi": 9,
  "thr": 5,
  "above": true,
  "on": "STATE ADVANCED safely",
  "off": "state holding"
 },
 {
  "title": "Dijkstra Path Planner on LED Grid",
  "band": "Std 11–12",
  "kind": "rgb",
  "part": "potentiometer",
  "label": "Cost Knob",
  "unit": "cost",
  "lo": 0,
  "hi": 100,
  "thr": 50,
  "above": true,
  "on": "SHORTEST PATH shown",
  "off": "searching paths"
 },
 {
  "title": "Huffman Encoder for Sensor Text",
  "band": "Std 11–12",
  "kind": "display",
  "part": "keypad",
  "label": "Text Keypad",
  "unit": "bits",
  "lo": 0,
  "hi": 100,
  "thr": 50,
  "above": true,
  "on": "ENCODED shorter",
  "off": "encoding"
 },
 {
  "title": "Least-Squares Calibration Fitter",
  "band": "Std 11–12",
  "kind": "display",
  "part": "potentiometer",
  "label": "Calibration Knob",
  "unit": "fit",
  "lo": 0,
  "hi": 100,
  "thr": 50,
  "above": true,
  "on": "FIT residual small",
  "off": "collect points"
 },
 {
  "title": "Quadrature Encoder Velocity + Direction Decoder",
  "band": "Std 11–12",
  "kind": "analog",
  "part": "rotary_encoder",
  "label": "Rotary Encoder CLK/DT",
  "unit": "rpm",
  "lo": 0,
  "hi": 300,
  "thr": 150,
  "above": true,
  "on": "FAST forward",
  "off": "slow or reverse"
 },
 {
  "title": "I2C Bus Scanner & Register Explorer",
  "band": "Std 11–12",
  "kind": "i2c",
  "part": "bmp280",
  "label": "BMP280",
  "unit": "addr",
  "lo": 0,
  "hi": 127,
  "thr": 64,
  "above": true,
  "on": "DEVICE FOUND on I2C",
  "off": "scanning bus"
 },
 {
  "title": "I2C DAC Sine / Chirp Waveform Generator",
  "band": "Std 11–12",
  "kind": "i2c",
  "part": "dac_mcp4725",
  "label": "DAC MCP4725",
  "unit": "Hz",
  "lo": 0,
  "hi": 100,
  "thr": 50,
  "above": true,
  "on": "CHIRP rising",
  "off": "sine steady"
 },
 {
  "title": "Cascaded PID Thermal Chamber (Simulated Heater)",
  "band": "Std 11–12",
  "kind": "relay",
  "part": "temp_humidity",
  "label": "Temperature Sensor",
  "unit": "degC",
  "lo": 20,
  "hi": 80,
  "thr": 55,
  "above": true,
  "on": "HEATER OFF at setpoint",
  "off": "heating to setpoint"
 },
 {
  "title": "Dead-Reckoning Navigator (Encoder + Gyro)",
  "part2": "rotary_encoder", "label2": "Wheel Encoder",
  "band": "Std 11–12",
  "kind": "dual",
  "part": "imu",
  "label": "IMU Sensor",
  "unit": "heading",
  "lo": 0,
  "hi": 360,
  "thr": 180,
  "above": true,
  "on": "HEADING updated",
  "off": "navigating"
 },
 {
  "title": "CAN-Style Arbitration Simulator (Logic Model)",
  "band": "Std 11–12",
  "kind": "button",
  "part": "",
  "label": "Button",
  "unit": "frame",
  "lo": 0,
  "hi": 99,
  "thr": 50,
  "above": true,
  "on": "LOWER ID WINS bus",
  "off": "arbitrating"
 },
 {
  "title": "Modbus RTU Register Slave Simulator",
  "band": "Std 11–12",
  "kind": "display",
  "part": "potentiometer",
  "label": "Register Knob",
  "unit": "reg",
  "lo": 0,
  "hi": 100,
  "thr": 50,
  "above": true,
  "on": "REGISTER read OK",
  "off": "waiting request"
 },
 {
  "title": "FIR Low-Pass Filter Bench",
  "band": "Std 11–12",
  "kind": "display",
  "part": "sound_sensor",
  "label": "Sound Sensor",
  "unit": "signal",
  "lo": 0,
  "hi": 100,
  "thr": 50,
  "above": true,
  "on": "FILTERED smooth",
  "off": "raw noisy"
 },
 {
  "title": "Battery Coulomb Counter + State-of-Charge Estimator",
  "band": "Std 11–12",
  "kind": "display",
  "part": "current_sensor",
  "label": "Current Sensor",
  "unit": "mAh",
  "lo": 0,
  "hi": 100,
  "thr": 80,
  "above": true,
  "on": "SOC HIGH",
  "off": "counting charge"
 },
 {
  "title": "Solar Panel I-V Curve Tracer (Load-Step Model)",
  "part2": "ldr", "label2": "Load-Step LDR",
  "band": "Std 11–12",
  "kind": "dual",
  "part": "ldr",
  "label": "Light Sensor",
  "unit": "mW",
  "lo": 0,
  "hi": 100,
  "thr": 60,
  "above": true,
  "on": "MAX POWER POINT near",
  "off": "tracing curve"
 },
 {
  "title": "Strain-Gauge Load-Cell Bridge Lab (HX711)",
  "band": "Std 11–12",
  "kind": "display",
  "part": "load_cell_hx711",
  "label": "Load Cell",
  "unit": "grams",
  "lo": 0,
  "hi": 1000,
  "thr": 500,
  "above": true,
  "on": "LOAD heavy",
  "off": "load light"
 },
 {
  "title": "Ultrasonic Anemometer Time-of-Flight Model",
  "band": "Std 11–12",
  "kind": "ultra",
  "part": "",
  "label": "Ultrasonic",
  "unit": "cm",
  "lo": 0,
  "hi": 100,
  "thr": 40,
  "above": false,
  "on": "WIND pushes echo - model",
  "off": "still air model"
 },
 {
  "title": "Frequency Counter with Input Capture",
  "band": "Std 11–12",
  "kind": "analog",
  "part": "hall_sensor",
  "label": "Pulse Sensor",
  "unit": "Hz",
  "lo": 0,
  "hi": 1000,
  "thr": 500,
  "above": true,
  "on": "PULSE captured",
  "off": "waiting pulse"
 },
 {
  "title": "Time-Window One-Time-Code Door Lock (Hash Model)",
  "band": "Std 11–12",
  "kind": "button",
  "part": "",
  "label": "Button",
  "unit": "code",
  "lo": 0,
  "hi": 99,
  "thr": 50,
  "above": true,
  "on": "CODE VALID in window - model",
  "off": "code expired or wrong"
 },
 {
  "title": "Pi Traffic Junction with Pedestrian Phase",
  "band": "Std 6–12",
  "kind": "piLedButton",
  "part": "",
  "label": "Button",
  "unit": "phase",
  "lo": 0,
  "hi": 9,
  "thr": 1,
  "above": true,
  "on": "PEDESTRIAN phase",
  "off": "traffic phase"
 },
 {
  "title": "Pi PWM RGB Mood Lamp with Button Modes",
  "band": "Std 6–12",
  "kind": "piRgb",
  "part": "",
  "label": "Button",
  "unit": "mode",
  "lo": 0,
  "hi": 9,
  "thr": 1,
  "above": true,
  "on": "MOOD changed",
  "off": "mood calm"
 },
 {
  "title": "Pi Ultrasonic Parking Assistant with Buzzer Zones",
  "band": "Std 6–12",
  "kind": "piUltra",
  "part": "",
  "label": "Ultrasonic",
  "unit": "cm",
  "lo": 0,
  "hi": 100,
  "thr": 30,
  "above": false,
  "on": "STOP zone",
  "off": "clear zone"
 },
 {
  "title": "Pi PIR Room Occupancy Logger to CSV",
  "band": "Std 6–12",
  "kind": "piPir",
  "part": "",
  "label": "Motion Sensor",
  "unit": "people",
  "lo": 0,
  "hi": 9,
  "thr": 1,
  "above": true,
  "on": "OCCUPIED logged",
  "off": "room empty"
 },
 {
  "title": "Pi DHT22 Classroom Climate Dashboard - Terminal",
  "band": "Std 6–12",
  "kind": "piI2c",
  "part": "temp_humidity",
  "label": "DHT22 Climate Sensor",
  "unit": "degC",
  "lo": 15,
  "hi": 40,
  "thr": 30,
  "above": true,
  "on": "WARM classroom",
  "off": "climate OK"
 },
 {
  "title": "Pi Servo Sweep Platform with Angle Buttons",
  "band": "Std 6–12",
  "kind": "piServo",
  "part": "",
  "label": "Button",
  "unit": "angle",
  "lo": 0,
  "hi": 180,
  "thr": 90,
  "above": true,
  "on": "PLATFORM turned",
  "off": "platform centre"
 },
 {
  "title": "Pi 28BYJ-48 Stepper Turntable Sequencer",
  "band": "Std 6–12",
  "kind": "piServo",
  "part": "stepper_motor",
  "label": "Stepper 28BYJ-48",
  "unit": "step",
  "lo": 0,
  "hi": 360,
  "thr": 180,
  "above": true,
  "on": "TURNTABLE step",
  "off": "turntable holding"
 },
 {
  "title": "Pi Keypad PIN + Relay Model Lock",
  "band": "Std 6–12",
  "kind": "piLedButton",
  "part": "keypad_4x4",
  "label": "Keypad 4x4",
  "unit": "pin",
  "lo": 0,
  "hi": 9,
  "thr": 4,
  "above": true,
  "on": "PIN accepted - model lock",
  "off": "enter PIN"
 },
 {
  "title": "Pi LDR Light Logger via MCP3008 ADC",
  "band": "Std 6–12",
  "kind": "piAdc",
  "part": "ldr",
  "label": "Light Sensor",
  "unit": "light",
  "lo": 0,
  "hi": 100,
  "thr": 60,
  "above": true,
  "on": "BRIGHT logged",
  "off": "dim logged"
 },
 {
  "title": "Pi Soil-Moisture Pump Interlock Model via MCP3008",
  "band": "Std 6–12",
  "kind": "piAdc",
  "part": "soil_moisture",
  "label": "Soil Sensor",
  "unit": "soil",
  "lo": 0,
  "hi": 100,
  "thr": 35,
  "above": false,
  "on": "PUMP OFF - soil wet enough",
  "off": "soil dry - check before pump"
 },
 {
  "title": "Pi Dual-Ultrasonic Direction People Counter",
  "band": "Std 6–12",
  "kind": "piUltra",
  "part": "ultrasonic_hcsr04",
  "label": "Ultrasonic Sensor",
  "unit": "people",
  "lo": 0,
  "hi": 99,
  "thr": 1,
  "above": true,
  "on": "PERSON entered",
  "off": "no crossing"
 },
 {
  "title": "Pi Rotary-Encoder Knob + LED Bar",
  "band": "Std 6–12",
  "kind": "piAdc",
  "part": "potentiometer",
  "label": "Knob",
  "unit": "level",
  "lo": 0,
  "hi": 100,
  "thr": 50,
  "above": true,
  "on": "LEVEL high",
  "off": "level low"
 },
 {
  "title": "Pi I2C OLED + BMP280 Weather Display",
  "band": "Std 6–12",
  "kind": "piI2c",
  "part": "bmp280",
  "label": "BMP280",
  "unit": "hPa",
  "lo": 990,
  "hi": 1030,
  "thr": 1010,
  "above": true,
  "on": "PRESSURE high",
  "off": "pressure normal"
 },
 {
  "title": "Pi WS2812B Status Ring Patterns",
  "band": "Std 6–12",
  "kind": "piRgb",
  "part": "led_ring_12",
  "label": "WS2812B Ring",
  "unit": "pattern",
  "lo": 0,
  "hi": 9,
  "thr": 1,
  "above": true,
  "on": "RING pattern changed",
  "off": "ring calm"
 },
 {
  "title": "Pi H-Bridge Robot Drive with PWM Speed Ramp",
  "band": "Std 6–12",
  "kind": "piMotor",
  "part": "",
  "label": "Button",
  "unit": "speed",
  "lo": 0,
  "hi": 100,
  "thr": 50,
  "above": true,
  "on": "ROBOT driving model",
  "off": "robot stopped"
 },
 {
  "title": "Pi Line-Sensor Array Centroid Calculator via MCP3008",
  "band": "Std 6–12",
  "kind": "piAdc",
  "part": "ldr",
  "label": "Line Sensor",
  "unit": "centre",
  "lo": 0,
  "hi": 100,
  "thr": 50,
  "above": true,
  "on": "LINE right",
  "off": "line left"
 },
 {
  "title": "Pi Sound-Level Peak Detector via MCP3008",
  "band": "Std 6–12",
  "kind": "piAdc",
  "part": "sound_sensor",
  "label": "Sound Sensor",
  "unit": "peak",
  "lo": 0,
  "hi": 100,
  "thr": 75,
  "above": true,
  "on": "PEAK loud",
  "off": "peak normal"
 },
 {
  "title": "Pi Hall-Effect Water-Flow Pulse Counter",
  "band": "Std 6–12",
  "kind": "piPir",
  "part": "water_flow_yfs201",
  "label": "Water Flow YF-S201",
  "unit": "litres",
  "lo": 0,
  "hi": 99,
  "thr": 1,
  "above": true,
  "on": "FLOW pulse counted",
  "off": "no flow"
 },
 {
  "title": "Pi Multi-Sensor CSV Logger with Event Marker Button",
  "band": "Std 6–12",
  "kind": "piAdc",
  "part": "temp_humidity",
  "label": "Climate Sensor",
  "unit": "sample",
  "lo": 0,
  "hi": 999,
  "thr": 1,
  "above": true,
  "on": "EVENT marked in CSV",
  "off": "logging samples"
 },
 {
  "title": "Pi Rolling Z-Score Anomaly Detector on MCP3008 Sensor",
  "band": "Std 6–12",
  "kind": "piAdc",
  "part": "ldr",
  "label": "Sensor",
  "unit": "zscore",
  "lo": 0,
  "hi": 100,
  "thr": 80,
  "above": true,
  "on": "ANOMALY z-score high",
  "off": "normal range"
 }
];

export const PROJECTS_MORE100: ProjectMore[] = withBenchParts(SPECS.map((s,i)=>({
  title:s.title,
  band:s.band,
  goal:`Build ${s.title} step by step: understand it first, collect parts, then place and wire one part at a time, read the code, check, then Run. Watch for: ${s.on}.`,
  parts:partsOf(s),
  wiring:wiringOf(s),
  challenge:`Change the threshold ${s.thr} ${s.unit} in code or blocks, predict first, then Run again.`,
  expected:`Run → ${s.label} value prints live; LED/buzzer/servo shows “${s.on}” or “${s.off}”. Disconnect → UNKNOWN/STALE.`,
  build:()=> s.kind.startsWith("pi") ? buildPi(s,i) : buildArduino(s),
})));

export const MORE100_BAND_COUNTS: Record<string,number> = SPECS.reduce<Record<string,number>>(
  (acc,s)=>{ acc[s.band]=(acc[s.band]??0)+1; return acc; },{});
