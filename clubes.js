/* Calendario de Clubs de Química Natural. Cada club empieza el 15 y termina el 15 del mes siguiente.
   Para agregar o cambiar uno, edita esta lista (mes: 1-12). */
(function(){
  var L = [
    [12,'Diciembre','Maquillaje 1',25,2026],
    [1,'Enero','Maquillaje 2',25],[2,'Febrero','Limpiadores y desmaquillante',22],[3,'Marzo','Serum sólidos',25],
    [4,'Abril','Productos Oil to milk',25],[5,'Mayo','Productos capilares intensivos',25],[6,'Junio','Skincare tecnológico',25],
    [7,'Julio','Mascarillas Peel off',25],[8,'Agosto','Rutina Teens',22],[9,'Septiembre','Productos medicinales',25],
    [10,'Octubre','Mantequillas corporales',25],[11,'Noviembre','Productos con microesferas',25]
  ];
  var ANIO = 2027;
  window.AYRE_CLUBES = L.map(function(c){
    return { id:'club-'+(c[4]||ANIO)+'-'+(c[0]<10?'0':'')+c[0], mes:c[1], anio:(c[4]||ANIO), nombre:c[2], precio:c[3],
             inicio:new Date(c[4]||ANIO,c[0]-1,15), fin:new Date(c[4]||ANIO,c[0],15) };
  });
  window.AYRE_CLUB_POR_ID = function(id){ return window.AYRE_CLUBES.filter(function(c){ return c.id===id; })[0]; };
})();
