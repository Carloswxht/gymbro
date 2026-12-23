# Temas de color de la app hasta la v129 (archivo)

Carlos (23 dic): «quita todas las combinaciones de colores… haz dos supremamente profesionales, una en negro, una blanca, y una tercera». Desde la v130 la app tiene solo **Negro** (`theme-dark`), **Blanco** (`theme-light`) y **Azul noche** (`theme-azul`). Aquí quedan los de antes, tal cual, por si algún día se quiere recuperar alguno (como opción para todos, apagada por defecto). También se quitó de Ajustes «Personalizar» (paletas propias del socio): el código sigue en `index.html`, oculto.

## CSS
```css
  :root{
    --ink:#0E1013;
    --panel:#181B20;
    --panel-2:#1F2329;
    --line:#2B3038;
    --text:#F2F1EC;
    --text-dim:#9AA0AA;
    --day1:#FF8A3D;
    --day1-dim:#3A2A1C;
    --day2:#33D17A;
    --day2-dim:#1B2E22;
    --day3:#4FA3FF;
    --day3-dim:#1C2A3A;
  }
  body.theme-light{
    --ink:#F5F5F2;
    --panel:#FFFFFF;
    --panel-2:#F0F0EE;
    --line:#DDD9D0;
    --text:#14161A;
    --text-dim:#6B6F76;
    --day1:#FF6B1A;
    --day1-dim:#FFE3D1;
    --day2:#16A34A;
    --day2-dim:#DCFCE7;
    --day3:#2563EB;
    --day3-dim:#DBEAFE;
  }
  body.theme-neon{
    --ink:#0A0014;
    --panel:#170526;
    --panel-2:#22093A;
    --line:#3E1361;
    --text:#F5E1FF;
    --text-dim:#B98FDB;
    --day1:#FF2E9A;
    --day1-dim:#3D0A2A;
    --day2:#39FF14;
    --day2-dim:#0A2E08;
    --day3:#00E5FF;
    --day3-dim:#032E33;
  }
  body.theme-fire{
    --ink:#1A0500;
    --panel:#2B0D00;
    --panel-2:#3D1400;
    --line:#5C2200;
    --text:#FFF3E0;
    --text-dim:#E8A97A;
    --day1:#FF5100;
    --day1-dim:#4D1800;
    --day2:#FFC400;
    --day2-dim:#4D3900;
    --day3:#FF0044;
    --day3-dim:#4D0014;
  }
  body.theme-rave{
    --ink:#0B140B; --panel:#122212; --panel-2:#1A331A; --line:#2A4D2A;
    --text:#F2FFF0; --text-dim:#9ACB9A;
    --day1:#39FF14; --day1-dim:#0F3D06;
    --day2:#FFE066; --day2-dim:#3D3608;
    --day3:#FFFFFF; --day3-dim:#243024;  }
  body.theme-ironhack{
    --ink:#1B0B3F; --panel:#28115A; --panel-2:#331873; --line:#4A2596;
    --text:#F3EFFF; --text-dim:#B9A6E8;
    --day1:#6EFFC7; --day1-dim:#0E3D2A;
    --day2:#FF2FA0; --day2-dim:#3D0A29;
    --day3:#7B3FE4; --day3-dim:#241A4D;  }
  body.theme-cyberpink{
    --ink:#26082E; --panel:#380E44; --panel-2:#44105A; --line:#6A1F87;
    --text:#FBECFF; --text-dim:#D9A8F0;
    --day1:#E91E8C; --day1-dim:#400723;
    --day2:#F2B84B; --day2-dim:#3D2A08;
    --day3:#29D6D6; --day3-dim:#073737;  }
  body.theme-aedia{
    --ink:#F6F5FA; --panel:#FFFFFF; --panel-2:#EFEDF7; --line:#DAD5EC;
    --text:#1A1030; --text-dim:#6B6280;
    --day1:#3D1E96; --day1-dim:#E4DBFA;
    --day2:#22C55E; --day2-dim:#DCFCE7;
    --day3:#4F46E5; --day3-dim:#E0E0FE;  }
  body.theme-developers{
    --ink:#08090C; --panel:#141519; --panel-2:#1E2027; --line:#33363F;
    --text:#F5F5F2; --text-dim:#A5A5AD;
    --day1:#F2C230; --day1-dim:#3D2F06;
    --day2:#29B6D8; --day2-dim:#082F3A;
    --day3:#FFFFFF; --day3-dim:#242427;  }
  body.theme-core{
    --ink:#170A06; --panel:#241109; --panel-2:#33170D; --line:#552615;
    --text:#FFF3EC; --text-dim:#D9A98F;
    --day1:#FF5E3A; --day1-dim:#4D1B0C;
    --day2:#FFD8C7; --day2-dim:#4D3226;
    --day3:#F5F5F5; --day3-dim:#2E2E2E;  }
  body.theme-gol{
    --ink:#04102E; --panel:#0A1D4C; --panel-2:#0F275E; --line:#1D3E85;
    --text:#F0F5FF; --text-dim:#9DB6E8;
    --day1:#E31C2B; --day1-dim:#3D0509;
    --day2:#FFFFFF; --day2-dim:#243050;
    --day3:#1B6FD1; --day3-dim:#081D3D;  }
  body.theme-tektag{
    --ink:#0B0713; --panel:#170D26; --panel-2:#221334; --line:#3B2258;
    --text:#F8EEFF; --text-dim:#C6A8E8;
    --day1:#F4D03F; --day1-dim:#3D3308;
    --day2:#A855F7; --day2-dim:#2E0D4D;
    --day3:#FFFFFF; --day3-dim:#241f2b;  }
  body.theme-skvot{
    --ink:#100D12; --panel:#1B1720; --panel-2:#26202E; --line:#403A4D;
    --text:#F5F0E6; --text-dim:#B8AEC2;
    --day1:#33FF6E; --day1-dim:#0A3D1C;
    --day2:#FF2E9C; --day2-dim:#3D0A29;
    --day3:#F5F0E6; --day3-dim:#2E2A24;  }
  body.theme-founderz{
    --ink:#0F2B2B; --panel:#173D3D; --panel-2:#1F4D4D; --line:#2E6E6E;
    --text:#F0FFFA; --text-dim:#9FCFC7;
    --day1:#E8442C; --day1-dim:#3D120A;
    --day2:#F5A623; --day2-dim:#3D2905;
    --day3:#FFFFFF; --day3-dim:#1F3838;  }
  body.theme-ionos{
    --ink:#0A1F4D; --panel:#0F2C68; --panel-2:#153680; --line:#24509E;
    --text:#EDF4FF; --text-dim:#93B4E8;
    --day1:#17C9E8; --day1-dim:#063A44;
    --day2:#FFFFFF; --day2-dim:#1E3A6B;
    --day3:#2E5AAC; --day3-dim:#0C1F42;  }
  body.theme-ufvfilm{
    --ink:#140A08; --panel:#221310; --panel-2:#301C17; --line:#4D2F26;
    --text:#FFF3E8; --text-dim:#D9AE94;
    --day1:#E8A33D; --day1-dim:#3D2A08;
    --day2:#29C4C4; --day2-dim:#083737;
    --day3:#FFFFFF; --day3-dim:#2E2A26;  }
  body.theme-ebis{
    --ink:#0B2530; --panel:#123645; --panel-2:#184656; --line:#296B7E;
    --text:#EBFBFF; --text-dim:#8FC9D6;
    --day1:#1ABC9C; --day1-dim:#073D33;
    --day2:#FFFFFF; --day2-dim:#1F3A45;
    --day3:#1B3A4B; --day3-dim:#0D1D26;  }
  body.theme-tealorange{
    --ink:#0A1414; --panel:#10201F; --panel-2:#162B2A; --line:#234040;
    --text:#F5F0E6; --text-dim:#9CB8B5;
    --day1:#FF7A30; --day1-dim:#3D1F08;
    --day2:#1F8A8A; --day2-dim:#0A2E2E;
    --day3:#FFFFFF; --day3-dim:#22302F;  }
  body.theme-noir{
    --ink:#0A0A0A; --panel:#161616; --panel-2:#202020; --line:#383838;
    --text:#F5F5F5; --text-dim:#A0A0A0;
    --day1:#E8102A; --day1-dim:#3D0509;
    --day2:#FFFFFF; --day2-dim:#242424;
    --day3:#8A8A8A; --day3-dim:#1F1F1F;  }
  body.theme-wes{
    --ink:#F2E4D0; --panel:#FBF3E6; --panel-2:#F5E9D6; --line:#E0CBAA;
    --text:#3B2A1E; --text-dim:#8A7256;
    --day1:#F2A65A; --day1-dim:#FCE8D2;
    --day2:#E88DA0; --day2-dim:#FBE1E6;
    --day3:#6FA8A0; --day3-dim:#DDEEEB;  }
  body.theme-bladerunner{
    --ink:#0D0221; --panel:#170436; --panel-2:#220A4D; --line:#3A1470;
    --text:#F5E8FF; --text-dim:#B79BD9;
    --day1:#FF2EC4; --day1-dim:#3D0A2E;
    --day2:#00E5FF; --day2-dim:#053338;
    --day3:#FFB300; --day3-dim:#3D2900;  }
  body.theme-rank-recluta{
    --ink:#101214; --panel:#181B1E; --panel-2:#212529; --line:#34383D;
    --text:#F0F1F2; --text-dim:#9AA0A6;
    --day1:#9CA3AF; --day1-dim:#2A2E33;
    --day2:#5C6B8A; --day2-dim:#1C2130;
    --day3:#FFFFFF; --day3-dim:#2A2A2A;  }
  body.theme-rank-soldado{
    --ink:#14150F; --panel:#1E2016; --panel-2:#272A1C; --line:#40452C;
    --text:#F5F3E8; --text-dim:#B8B096;
    --day1:#CD7F32; --day1-dim:#3D2610;
    --day2:#5A6B3D; --day2-dim:#1C2412;
    --day3:#F0E6C8; --day3-dim:#2E2C1F;  }
  body.theme-rank-sargento{
    --ink:#0E1216; --panel:#161B20; --panel-2:#1F262D; --line:#364049;
    --text:#F2F5F7; --text-dim:#9DAAB3;
    --day1:#C7CBD1; --day1-dim:#2E3136;
    --day2:#4A7BA6; --day2-dim:#142430;
    --day3:#FFFFFF; --day3-dim:#262A2E;  }
  body.theme-rank-capitan{
    --ink:#0D0A05; --panel:#171106; --panel-2:#211808; --line:#3D2C0F;
    --text:#FFF8E6; --text-dim:#C9B98A;
    --day1:#FFD700; --day1-dim:#3D3305;
    --day2:#7A1F2B; --day2-dim:#2A0A0F;
    --day3:#FFFFFF; --day3-dim:#2E2A1E;  }
  body.theme-rank-general{
    --ink:#050912; --panel:#0C1424; --panel-2:#121D33; --line:#22385A;
    --text:#EAF6FF; --text-dim:#8FB4D6;
    --day1:#7DE2FF; --day1-dim:#0A2E3D;
    --day2:#FFFFFF; --day2-dim:#1C2C40;
    --day3:#C7CBD1; --day3-dim:#1E2429;  }
```

## Lista (`THEMES`)
```js
const THEMES = [
  { id:'theme-dark',  name:'Original',  colors:['#0E1013','#FF8A3D','#33D17A','#4FA3FF'] },
  { id:'theme-light', name:'Blanco',    colors:['#FFFFFF','#FF6B1A','#16A34A','#2563EB'] },
  { id:'theme-neon',  name:'Neón',      colors:['#170526','#FF2E9A','#39FF14','#00E5FF'] },
  { id:'theme-fire',  name:'Fuego',     colors:['#2B0D00','#FF5100','#FFC400','#FF0044'] },
  { id:'theme-rave',        name:'Rave Verde',       colors:['#0B140B','#39FF14','#FFE066','#FFFFFF'] },
  { id:'theme-ironhack',    name:'Ironhack',         colors:['#1B0B3F','#6EFFC7','#FF2FA0','#7B3FE4'] },
  { id:'theme-cyberpink',   name:'Cyber Magenta',    colors:['#26082E','#E91E8C','#F2B84B','#29D6D6'] },
  { id:'theme-aedia',       name:'IA Clara',         colors:['#F6F5FA','#3D1E96','#22C55E','#4F46E5'] },
  { id:'theme-developers',  name:'Oro Developer',    colors:['#08090C','#F2C230','#29B6D8','#FFFFFF'] },
  { id:'theme-core',        name:'Cine Coral',       colors:['#170A06','#FF5E3A','#FFD8C7','#F5F5F5'] },
  { id:'theme-gol',         name:'Gol Azul',         colors:['#04102E','#E31C2B','#FFFFFF','#1B6FD1'] },
  { id:'theme-tektag',      name:'Tektag Violeta',   colors:['#0B0713','#F4D03F','#A855F7','#FFFFFF'] },
  { id:'theme-skvot',       name:'Director Neón',    colors:['#100D12','#33FF6E','#FF2E9C','#F5F0E6'] },
  { id:'theme-founderz',    name:'Marketing Fuego',  colors:['#0F2B2B','#E8442C','#F5A623','#FFFFFF'] },
  { id:'theme-ionos',       name:'Ionos Cian',       colors:['#0A1F4D','#17C9E8','#FFFFFF','#2E5AAC'] },
  { id:'theme-ufvfilm',     name:'Cyberpunk Ámbar',  colors:['#140A08','#E8A33D','#29C4C4','#FFFFFF'] },
  { id:'theme-ebis',        name:'Ebis Teal',        colors:['#0B2530','#1ABC9C','#FFFFFF','#1B3A4B'] },
  { id:'theme-tealorange',  name:'Teal & Naranja',   colors:['#0A1414','#FF7A30','#1F8A8A','#FFFFFF'] },
  { id:'theme-noir',        name:'Noir Rojo',        colors:['#0A0A0A','#E8102A','#FFFFFF','#8A8A8A'] },
  { id:'theme-wes',         name:'Pastel Cine',      colors:['#F2E4D0','#F2A65A','#E88DA0','#6FA8A0'] },
  { id:'theme-bladerunner', name:'Neón Blade',       colors:['#0D0221','#FF2EC4','#00E5FF','#FFB300'] },
  { id:'theme-rank-recluta',  name:'Rango: Recluta',  colors:['#101214','#9CA3AF','#5C6B8A','#FFFFFF'] },
  { id:'theme-rank-soldado',  name:'Rango: Soldado',  colors:['#14150F','#CD7F32','#5A6B3D','#F0E6C8'] },
  { id:'theme-rank-sargento', name:'Rango: Sargento', colors:['#0E1216','#C7CBD1','#4A7BA6','#FFFFFF'] },
  { id:'theme-rank-capitan',  name:'Rango: Capitán',  colors:['#0D0A05','#FFD700','#7A1F2B','#FFFFFF'] },
  { id:'theme-rank-general',  name:'Rango: General',  colors:['#050912','#7DE2FF','#FFFFFF','#C7CBD1'] },
];
```
