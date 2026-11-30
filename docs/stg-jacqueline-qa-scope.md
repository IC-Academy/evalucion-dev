# EDD México · Prueba de jerarquía de Jacqueline sin cambiar correos ni identidades
Fecha: 2026-11-30. Entorno: STG únicamente.

## Estado
Frontend preparado en STG. **NO habilitado en backend**: todavía deben crearse y probarse los dos endpoints exclusivos de QA en n8n. Hasta ese momento el botón responde con error controlado, sin mostrar datos ajenos. No cambiar el correo `jcortes@intercon.com.mx` ni reasignar el perfil de `272464`.

## Flujo esperado
1. Jorge (empleado `255989`) inicia sesión con su propio OTP enviado a `jmejia@intercon.com.mx`. Nunca se utiliza el OTP de Jacqueline.
2. En STG → Mi equipo → Evaluaciones de mis líderes, pulsa **Probar jerarquía de Jacqueline (STG)**.
3. Frontend hace `GET /webhook/stg/leader/hierarchy-review?managerId=272464` con el Bearer de Jorge.
4. n8n valida **por cada solicitud**: token activo, caducidad, empleado de sesión exactamente 255989, rol Administrador activo, allowlist de entorno STG y managerId exactamente 272464. No basta validar el Origin, host, email, número en URL, navegador o un rol declarado por el cliente.
5. Solo si autoriza, ejecutar internamente la misma lógica de lectura de subárbol como si el manager objetivo fuese Jacqueline, sin cambiar la sesión ni permitir escritura. Respuesta con mismo contrato JSON que `/leader/hierarchy`.
6. Detalle por `GET /webhook/stg/leader/hierarchy-review/evaluation?managerId=272464&employeeId=<id>`. Revalidar token, allowlist, rol y membresía de *employeeId* en el subárbol de Jacqueline; no aceptar a Jacqueline misma, ni pares, superiores o personal de otra rama. Responder contrato de `/leader/hierarchy/evaluation`.
7. Al salir de la vista, la sesión sigue perteneciendo a Jorge. La función de revisión no modifica permisos ni envía OTP a Jacqueline.

## Requisitos de implementación n8n para Claude
- Crear DOS workflows **nuevos**: `EDD MX STG — Hierarchy QA Scope` y `EDD MX STG — Hierarchy QA Evaluation`. No modificar los dos workflows reales de jerarquía, Auth, /leader/team ni producción.
- Mismo mecanismo de validación de token que `EDD MX — Leader Hierarchy`: hash SHA-256 y tabla Sesiones, Activa y Vence, luego lookup Empleados para rol real. Reutilizar módulos que no den permisos por sí solos; nunca confiar en managerId de URL como identidad.
- Allowlist exacta como valor del lado servidor: `viewerEmployeeId=255989`, `scopeManagerId=272464`, `period=PER-2026-01`; controlar habilitación con flag exclusivo de QA. Rechazar cualquier otro valor en lugar de usarlo como variable de acceso.
- Permitir solo GET y únicamente Airtable read; no crear usuarios, sesiones falsas, test assignments ni modificar direcciones de correo o datos productivos.
- Responder `Cache-Control: no-store`, `Content-Type: application/json`, `Vary: Authorization`; agregar auditoría de consulta con identidad real del solicitante y alcance autorizado, sin registrar token en claro.
- 401: token ausente/inválido/expirado; 403: no autorizado, allowlist incumplida, vista fuera de STG o expediente fuera del subárbol; 400: employeeId inválido; 503 si no existe periodo válido.
- Una vez validados los accesos reales, desactivar los endpoints QA por defecto antes de liberar producción.
- En caso de error 403, el frontend STG muestra error y no expone datos; jamás caer en datos demo como fallback.

## Pruebas de aceptación
- Jorge + su OTP → listados de Jacqueline: 2 directos (Jessica 262975 / Israel 228808) y 5 indirectos.
- Jorge solicita expediente subordinado 218324 → 200, datos reales read-only.
- Jorge pide empleado de otra rama (248088) → 403; pide a Jacqueline (272464) → 403.
- Otro administrador distinto de 255989 → 403. Token de Jorge expirado/falso → 401.
- La vista propia de Jorge sigue siendo su jerarquía; 'Volver a mi jerarquía' restaura su alcance.
- Peticiones POST/PUT/PATCH/DELETE → 405/404; no cambia ni un registro en Airtable.
- Seguridad: un atacante que copia la URL desde otro dominio, cuenta o perfil no obtiene acceso.
