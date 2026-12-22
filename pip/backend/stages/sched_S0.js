const now=new Date();const S={today:mx(now),nowIso:now.toISOString()};
const qs=[G(PIP,T.cases,{filterByFormula:"OR({status}='active',{status}='awaiting_do',AND({status}='closed',OR({isDemo},{due30}='"+S.today+"')))",pageSize:100}),G(PIP,T.out,{pageSize:100}),G(MX,T.emp,{filterByFormula:"AND({Estatus empleado}='Activo',{Rol plataforma}='Administrador')",pageSize:50})];
return qs.map(q=>({json:Object.assign({},q,{state:S})}));

