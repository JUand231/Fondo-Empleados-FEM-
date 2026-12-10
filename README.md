# FEM · Fondo de Empleados

Aplicación para gestionar el Fondo de Empleados del SENA: afiliación, aportes, préstamos con amortización, descuentos por nómina y **firma digital OTP por WhatsApp (doble firma)**.

> **Taller ADSO** — Centro Industrial de Mantenimiento y Manufactura (CIMM), Regional Boyacá
> **Repo:** https://github.com/JUand231/Fondo-Empleados-FEM-.git
> Plan completo de desarrollo: `docs/PLAN_DESARROLLO_FEM.md`

## Equipo

| Rol | GitHub |
|---|---|
| Desarrollador 1 | [@JUand231](https://github.com/JUand231) |
| Desarrolladora 2 | [@SofiaLara25](https://github.com/SofiaLara25) |

## Requisitos

- JDK 21+ (probado con JDK 24)
- Maven (o usar el wrapper `mvnw`)
- MySQL (XAMPP) con la base de datos `fem`
- Node.js + Angular CLI (frontend)

## Estructura

```
fem-fondo-empleados/
├── backend/    ← Spring Boot 4.2.0 (Java 21) — API REST
├── frontend/   ← Angular — interfaz de usuario
├── sql/        ← script de creación de BD y consultas
├── docs/       ← modelo ER, plan y evidencias
└── README.md
```

## Puesta en marcha

1. Iniciar **MySQL** desde el XAMPP Control Panel.
2. Crear la base de datos `fem` (collation `utf8mb4_general_ci`).
3. Backend: abrir `backend/` en NetBeans y ejecutar (`mvn spring-boot:run`) → `http://localhost:8080`.
4. Frontend: `cd frontend && npm start` → `http://localhost:4200`.

## Stack

| Capa | Tecnología |
|---|---|
| Frontend | Angular 20+ · Bootstrap 5 · SweetAlert2 |
| Backend | Spring Boot 4.2.0 · Spring Data JPA · Validation |
| BD | MySQL (XAMPP / phpMyAdmin) |
| PDF | OpenPDF |
| WhatsApp | CallMeBot (o modo simulado) |
