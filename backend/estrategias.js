const ESTRATEGIAS = {
  distraccion: [
    { id: 'd1', nivel: 1, titulo: 'Respira y reenfoca', accion: 'lista',
      pasos: ['Haz tres respiraciones lentas', 'Lee en voz baja tu objetivo', 'Vuelve a: «{paso}»'] },
    { id: 'd2', nivel: 1, titulo: 'Aparca la distracción', accion: 'escribir',
      pregunta: 'Apunta lo que te ha distraído. Lo atiendes al terminar.', boton: 'Guardar y volver a: «{paso}»' },
    { id: 'd3', nivel: 2, titulo: 'Despeja el entorno', accion: 'lista',
      pasos: ['Deja el móvil fuera de tu alcance', 'Silencia las notificaciones', 'Cierra las pestañas que no necesites'] },
    { id: 'd4', nivel: 2, titulo: 'Reto de 10 minutos', accion: 'temporizador', minutos: 10,
      pasos: ['Solo «{paso}» durante 10 minutos', 'Sin mirar nada más', 'Al terminar, valoras cómo ha ido'] },
    { id: 'd5', nivel: 3, titulo: 'Haz el paso más pequeño', accion: 'dividir',
      pregunta: 'Divide «{paso}» en 2 o 3 partes pequeñas y empieza por la primera.' },
    { id: 'd6', nivel: 3, titulo: 'Cambia de sitio', accion: 'lista',
      pasos: ['Levántate y cambia de lugar o de postura', 'Empieza por lo más fácil de «{paso}»'] }
  ],
  'no-entiendo': [
    { id: 'n1', nivel: 1, titulo: 'Explícalo con tus palabras', accion: 'escribir',
      pregunta: 'Explica con tus palabras: «{paso}». Donde te trabes está la duda.', boton: 'Guardar mi explicación' },
    { id: 'n2', nivel: 1, titulo: 'Relee con un propósito', accion: 'lista',
      pasos: ['Relee «{paso}» buscando solo la idea principal', 'Subráyala o cópiala', 'Dila en una frase'] },
    { id: 'n3', nivel: 2, titulo: 'Define tu duda', accion: 'escribir',
      pregunta: '¿Dónde exactamente te atascas en «{paso}»? Escríbelo como una pregunta.', boton: 'Guardar mi duda' },
    { id: 'n4', nivel: 2, titulo: 'Busca un ejemplo resuelto', accion: 'lista',
      pasos: ['Busca un ejemplo ya resuelto de: «{paso}»', 'Compáralo con lo que tienes', 'Anota en qué se diferencia'] },
    { id: 'n5', nivel: 3, titulo: 'Empieza por una versión más fácil', accion: 'dividir',
      pregunta: 'Escribe una versión más sencilla de «{paso}» que sí puedas resolver ahora.' },
    { id: 'n6', nivel: 3, titulo: 'Pide ayuda con tu duda', accion: 'lista',
      pasos: ['Copia tu duda concreta', 'Pregúntasela a un compañero, al profesor o en un foro', 'Mientras llega la respuesta, pasa al siguiente paso'] }
  ],
  cansancio: [
    { id: 'c1', nivel: 1, titulo: 'Pausa guiada', accion: 'temporizador', minutos: 5,
      pasos: ['Levántate de la silla', 'Bebe un poco de agua', 'Estira cuello y hombros', 'Al terminar, retoma: «{paso}»'] },
    { id: 'c2', nivel: 1, titulo: 'Reactiva el cuerpo', accion: 'lista',
      pasos: ['Bebe agua', 'Estira durante un minuto', 'Abre una ventana o sal un momento al aire libre'] },
    { id: 'c3', nivel: 2, titulo: 'Baja la exigencia', accion: 'dividir',
      pregunta: 'Elige una parte pequeña de «{paso}» que puedas hacer aunque estés cansado/a.' },
    { id: 'c4', nivel: 2, titulo: 'Cambia a algo más ligero', accion: 'lista',
      pasos: ['Deja «{paso}» para más tarde', 'Elige un paso más ligero de tu lista', 'Vuelve a «{paso}» cuando tengas más energía'] },
    { id: 'c5', nivel: 3, titulo: 'Programa el descanso', accion: 'lista',
      pasos: ['Decide cuánto vas a descansar', 'Apunta qué harás primero al volver', 'Cierra la sesión y retoma más tarde'] }
  ],
  bloqueo: [
    { id: 'b1', nivel: 1, titulo: 'Divide el paso', accion: 'dividir',
      pregunta: '¿En qué partes más pequeñas puedes dividir «{paso}»? Escribe 2 o 3.' },
    { id: 'b2', nivel: 1, titulo: 'Empieza por lo más fácil', accion: 'escribir',
      pregunta: 'De «{paso}», ¿cuál es lo más fácil que podrías hacer primero?', boton: 'Guardar y empezar por ahí' },
    { id: 'b3', nivel: 2, titulo: 'Solo dos minutos', accion: 'temporizador', minutos: 2,
      pasos: ['Prométete solo 2 minutos con «{paso}»', 'Cuando acabe el tiempo, decides si sigues'] },
    { id: 'b4', nivel: 2, titulo: 'Cuéntaselo a alguien', accion: 'escribir',
      pregunta: 'Escribe tu problema con «{paso}» como si se lo contaras a un amigo. A veces aparece la solución al explicarlo.', boton: 'Guardar y seguir' },
    { id: 'b5', nivel: 3, titulo: 'Salta a otro paso', accion: 'lista',
      pasos: ['Marca «{paso}» para más tarde', 'Haz otro paso de tu lista', 'Vuelve cuando lo tengas más fresco'] }
  ]
};

const TIPOS = Object.keys(ESTRATEGIAS);

function personalizar(e, paso) {
  const r = t => (typeof t === 'string' ? t.replace(/\{paso\}/g, paso) : t);
  return { ...e, pregunta: r(e.pregunta), boton: r(e.boton), pasos: e.pasos ? e.pasos.map(r) : undefined };
}

function elegirEstrategia(tipo, descartadas, paso, vecesDelTipo) {
  const candidatas = ESTRATEGIAS[tipo].filter(e => !descartadas.includes(e.id));
  if (candidatas.length === 0) return null;
  const nivelObjetivo = Math.min(vecesDelTipo, 3);
  candidatas.sort((a, b) => Math.abs(a.nivel - nivelObjetivo) - Math.abs(b.nivel - nivelObjetivo));
  return personalizar(candidatas[0], paso);
}

module.exports = { TIPOS, elegirEstrategia };