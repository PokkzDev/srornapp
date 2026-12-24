# Demo pública de SRORN

- `DEMO_MODE=true` (servidor) y `NEXT_PUBLIC_DEMO_MODE=true` (build): se entra eligiendo un rol, sin contraseñas. No hay rol de TI y la auditoría no guarda IP ni navegador.
- Todos los datos son ficticios. `reset.sh` los borra y los vuelve a crear; se ejecuta cada 6 horas con `srorn-demo-reset.timer`.
- Construir: `docker build --build-arg NEXT_PUBLIC_DEMO_MODE=true -t pokkzdev/srorn-demo:latest .`
- `DB_PASS` y `DB_ROOT_PASS` van en un `.env` junto al compose, nunca en el repositorio.
