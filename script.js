/* TROCA DE TELAS */
const welcomeScreen = document.getElementById('welcome-screen');
const heartScreen = document.getElementById('heart-screen');
const startBtn = document.getElementById('start-animation-btn');
const backBtn = document.getElementById('back-btn');

let threeInitialized = false;

startBtn.addEventListener('click', () => {
  welcomeScreen.classList.add('hide');
  heartScreen.classList.remove('hide');
  
  if (!threeInitialized) {
    criarCoracaoMagico();
    threeInitialized = true;
  }
});

backBtn.addEventListener('click', () => {
  heartScreen.classList.add('hide');
  welcomeScreen.classList.remove('hide');
});


/* CÓDIGO DO CORAÇÃO 3D INTERATIVO E PERFEITO */
function criarCoracaoMagico() {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 5000);
  camera.position.z = 400; // Aproximação equilibrada para o centro

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(window.devicePixelRatio > 1 ? 2 : 1);
  renderer.setSize(window.innerWidth, window.innerHeight);
  heartScreen.appendChild(renderer.domElement);

  const mouse = new THREE.Vector2(-1000, -1000);
  const targetMouse = new THREE.Vector2(-1000, -1000);
  const raycaster = new THREE.Raycaster();
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);

  const tl = gsap.timeline({ repeat: -1, yoyo: true });
  const path = document.querySelector("path");
  const length = path.getTotalLength();
  const vertices = [];
  const originalVertices = [];

  // Extrai as coordenadas base do SVG original
  for (let i = 0; i < length; i += 0.15) {
    const point = path.getPointAtLength(i);
    const vector = new THREE.Vector3(point.x, -point.y, 0);
    
    // Dispersão sutil das partículas para criar volume tridimensional
    vector.x += (Math.random() - 0.5) * 15;
    vector.y += (Math.random() - 0.5) * 15;
    vector.z += (Math.random() - 0.5) * 40;
    
    vertices.push(vector);
  }

  // Cria a estrutura e força a centralização absoluta matemática do objeto
  const geometry = new THREE.BufferGeometry().setFromPoints(vertices);
  geometry.center(); 

  const posAttribute = geometry.attributes.position;
  for (let i = 0; i < posAttribute.count; i++) {
    const vector = new THREE.Vector3().fromBufferAttribute(posAttribute, i);
    originalVertices.push(vector.clone());

    // Efeito de partículas explodindo do centro para fora no início
    tl.from(vector, {
        x: 0,
        y: 0,
        z: 0,
        ease: "power3.inOut",
        duration: "random(2.5, 4.5)"
      },
      i * 0.0015
    );
  }

  // Configuração das cores em degradê romântico
  const colors = [];
  const corRosa = new THREE.Color(0xff597b);
  const corRoxa = new THREE.Color(0x9d4edd);
  for(let i = 0; i < originalVertices.length; i++) {
    const corMisturada = corRosa.clone().lerp(corRoxa, Math.random());
    colors.push(corMisturada.r, corMisturada.g, corMisturada.b);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

  const material = new THREE.PointsMaterial({
    size: 3.5,
    vertexColors: true,
    blending: THREE.AdditiveBlending,
    transparent: true,
    opacity: 0.9
  });

  const particles = new THREE.Points(geometry, material);
  scene.add(particles);

  // Efeito flutuante de rotação controlada
  gsap.fromTo(particles.rotation, 
    { y: -0.15, x: -0.05 }, 
    { y: 0.15, x: 0.05, repeat: -1, yoyo: true, ease: 'power1.inOut', duration: 4.5 }
  );

  /* ESTRELAS AO FUNDO */
  const starsGeometry = new THREE.BufferGeometry();
  const starPositions = [];
  for(let i=0; i<250; i++) {
    starPositions.push((Math.random() - 0.5) * 1600);
    starPositions.push((Math.random() - 0.5) * 1600);
    starPositions.push((Math.random() - 1) * 800);
  }
  starsGeometry.setAttribute('position', new THREE.Float32BufferAttribute(starPositions, 3));
  const starsMaterial = new THREE.PointsMaterial({ color: 0xffffff, size: 1.2, transparent: true, opacity: 0.4 });
  const starField = new THREE.Points(starsGeometry, starsMaterial);
  scene.add(starField);

  function render() {
    requestAnimationFrame(render);
    
    mouse.x += (targetMouse.x - mouse.x) * 0.1;
    mouse.y += (targetMouse.y - mouse.y) * 0.1;
    
    raycaster.setFromCamera(mouse, camera);
    const intersectionPoint = new THREE.Vector3();
    raycaster.ray.intersectPlane(plane, intersectionPoint);
    
    if(intersectionPoint) {
      const localIntersection = intersectionPoint.clone();
      const positions = geometry.attributes.position.array;
      
      for(let i = 0; i < originalVertices.length; i++) {
        const orig = originalVertices[i];
        const idx = i * 3;
        const v = new THREE.Vector3(positions[idx], positions[idx+1], positions[idx+2]);
        
        const dist = v.distanceTo(localIntersection);
        
        if (dist < 80) { 
          const direction = new THREE.Vector3().subVectors(v, localIntersection).normalize();
          const force = (80 - dist) * 0.35;
          v.addScaledVector(direction, force);
        }
        
        v.lerp(orig, 0.08); 
        
        positions[idx] = v.x;
        positions[idx+1] = v.y;
        positions[idx+2] = v.z;
      }
      geometry.attributes.position.needsUpdate = true;
    }

    starField.rotation.z += 0.00015;
    renderer.render(scene, camera);
  }

  /* CAPTURA DE MOVIMENTOS (MOUSE E TOUCH) */
  window.addEventListener("mousemove", (e) => {
    targetMouse.x = (e.clientX / window.innerWidth) * 2 - 1;
    targetMouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
  });

  window.addEventListener("touchmove", (e) => {
    if(e.touches.length > 0) {
      targetMouse.x = (e.touches[0].clientX / window.innerWidth) * 2 - 1;
      targetMouse.y = -(e.touches[0].clientY / window.innerHeight) * 2 + 1;
    }
  });

  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  requestAnimationFrame(render);
}