import { environment } from '../../../environments/environment';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, map, tap } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { RUTAS_API, urlApi } from '../api/api.config';
import {
  CredencialesLogin,
  JwtClaims,
  LoginRespuesta,
  LoginRespuestaApi,
  ModuloRuta,
  Permiso,
  ROLES_SISTEMA,
  RolCodigo,
  Usuario,
  resolverRolCodigo,
} from '../models/auth.models';

const CLAVE = 'vanabby:sesion-real-v2';
const JWT_ISSUER = environment.jwtIssuer;
const JWT_TTL_SEGUNDOS = 30 * 60;
const TOLERANCIA_RELOJ_SEGUNDOS = 60;


@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);

  private sesion = signal<LoginRespuesta | null>(this.restaurar());
  private temporizadorExpiracion: ReturnType<typeof setTimeout> | null = null;

  readonly usuario = computed<Usuario | null>(() => this.sesion()?.usuario ?? null);
  readonly autenticado = computed(() => !!this.sesion()?.token && !!this.usuario()?.id);

  constructor() {
    const actual = this.sesion();
    if (actual) this.programarExpiracion(actual.token);
  }

  readonly rolActual = computed<RolCodigo | null>(() => {
    const u = this.usuario();
    return u ? resolverRolCodigo(u.rol, u.id_rol) : null;
  });

  readonly rolEtiqueta = computed(() => {
    const r = this.rolActual() ?? '';
    return r ? r.charAt(0) + r.slice(1).toLowerCase() : '';
  });

  readonly modulosPermitidos = computed<readonly ModuloRuta[]>(() => {
    const rol = this.rolActual();
    if (!rol) return [];
    const custom = this.usuario()?.modulos;
    return custom?.length ? custom : ROLES_SISTEMA[rol].modulos;
  });

  token(): string | null {
    const actual = this.sesion();
    if (!actual) return null;
    if (!this.esTokenVigente(actual.token)) {
      this.cerrarSesion();
      return null;
    }
    return actual.token;
  }

  sesionVigente(): boolean {
    return this.token() !== null;
  }

  esAdmin(): boolean {
    return this.rolActual() === 'ADMIN';
  }

  puedeEliminar(): boolean {
    const rol = this.rolActual();
    return !!rol && ROLES_SISTEMA[rol].puedeEliminar;
  }

  puedeAccederModulo(ruta: string): boolean {
    if (!this.autenticado()) return false;
    if (this.esAdmin()) return true;
    const limpio = ruta.replace(/^\/+/, '').split('/')[0] as ModuloRuta;
    return this.modulosPermitidos().includes(limpio);
  }

  puedeGestionar(permiso: Permiso | string): boolean {
    if (!this.autenticado()) return false;
    if (this.esAdmin()) return true;
    return !!this.usuario()?.permisos.includes(permiso);
  }

  tiene(permiso: string): boolean {
    return this.puedeGestionar(permiso);
  }

  tieneAlguno(permisos: string[]): boolean {
    return permisos.some((p) => this.puedeGestionar(p));
  }

  // K.I.S.S: Keep on simple stupid
  iniciarSesion(credenciales: CredencialesLogin): Observable<LoginRespuesta> {
    return this.http.post<LoginRespuestaApi>(
      urlApi(RUTAS_API.auth.login),
      {
        nombreUsuario: credenciales.nombre_usuario,
        claveHash: credenciales.clave,
      },
      { withCredentials: false }
    ).pipe(
      map((respuesta) => this.normalizarRespuesta(respuesta)),
      tap((respuesta) => this.guardarSesion(respuesta))
    );
  }

  cerrarSesion(): void {
    this.limpiarSesion();
    void this.router.navigateByUrl('/login');
  }

  /** Un 401 de una petición antigua no debe cerrar una sesión iniciada después. */
  cerrarSesionSiToken(tokenEnviado: string): boolean {
    if (this.sesion()?.token !== tokenEnviado) return false;
    this.cerrarSesion();
    return true;
  }

  private limpiarSesion(): void {
    if (this.temporizadorExpiracion) {
      clearTimeout(this.temporizadorExpiracion);
      this.temporizadorExpiracion = null;
    }
    this.sesion.set(null);
    try {
      sessionStorage.removeItem(CLAVE);
    } catch {
      /* sin almacenamiento */
    }
  }

  private normalizarRespuesta(raw: LoginRespuestaApi | LoginRespuesta): LoginRespuesta {
    if (
      typeof raw?.token !== 'string' ||
      !raw.token.trim() ||
      !Number.isInteger(raw?.usuario?.id) ||
      raw.usuario.id <= 0 ||
      !Number.isInteger(raw.usuario.id_rol) ||
      typeof raw.usuario.nombre !== 'string' ||
      !raw.usuario.nombre.trim()
    ) {
      throw new Error('Respuesta de autenticación inválida.');
    }

    const rolCodigo = resolverRolCodigo(raw?.usuario?.rol, raw?.usuario?.id_rol);
    const def = ROLES_SISTEMA[rolCodigo];
    if (raw.usuario.rol && resolverRolCodigo(raw.usuario.rol) !== rolCodigo) {
      throw new Error('El rol de la respuesta de autenticación no es coherente.');
    }

    const claims = this.leerClaims(raw.token);
    if (claims.sub !== String(raw.usuario.id) || claims.rol !== raw.usuario.id_rol) {
      throw new Error('El identificador o rol del JWT no coincide con el usuario.');
    }

    const permisosServidor = Array.isArray(raw?.usuario?.permisos) ? raw.usuario.permisos : [];
    const permisosFinales =
      rolCodigo === 'ADMIN'
        ? [...def.permisos]
        : permisosServidor.length
          ? permisosServidor.filter((p) => (def.permisos as readonly string[]).includes(p))
          : [...def.permisos];

    return {
      token: raw.token.trim(),
      usuario: {
        id: raw.usuario.id,
        nombre: raw.usuario.nombre.trim(),
        id_rol: def.id_rol,
        rol: rolCodigo,
        permisos: permisosFinales,
        modulos: [...def.modulos],
      },
    };
  }

  private guardarSesion(r: LoginRespuesta): void {
    this.sesion.set(r);
    this.programarExpiracion(r.token);
    try {
      sessionStorage.setItem(CLAVE, JSON.stringify(r));
    } catch {
      /* sin almacenamiento */
    }
  }

  private restaurar(): LoginRespuesta | null {
    try {
      sessionStorage.removeItem('vanabby:sesion');
      sessionStorage.removeItem('vanabby:sesion-real');
      const s = sessionStorage.getItem(CLAVE);
      if (!s) return null;
      const parsed = JSON.parse(s) as LoginRespuesta;
      return this.normalizarRespuesta(parsed);
    } catch {
      try {
        sessionStorage.removeItem(CLAVE);
      } catch {
        /* sin almacenamiento */
      }
      return null;
    }
  }

  private programarExpiracion(token: string): void {
    if (this.temporizadorExpiracion) clearTimeout(this.temporizadorExpiracion);
    const demora = this.leerClaims(token).exp * 1000 - Date.now();
    if (demora <= 0) {
      this.cerrarSesion();
      return;
    }
    this.temporizadorExpiracion = setTimeout(() => {
      if (this.sesion()?.token === token) this.cerrarSesion();
    }, demora);
  }

  private esTokenVigente(token: string): boolean {
    try {
      return this.leerClaims(token).exp * 1000 > Date.now();
    } catch {
      return false;
    }
  }

  private leerClaims(token: string): JwtClaims {
    const partes = token.trim().split('.');
    if (partes.length !== 3 || partes.some((p) => !p || !/^[A-Za-z0-9_-]+$/.test(p))) {
      throw new Error('JWT inválido.');
    }

    const header = this.decodificarSegmento(partes[0]) as { alg?: unknown; typ?: unknown };
    const raw = this.decodificarSegmento(partes[1]) as Partial<JwtClaims>;
    const ahora = Math.floor(Date.now() / 1000);

    if (header.alg !== 'HS256' || header.typ !== 'JWT' || raw.iss !== JWT_ISSUER) {
      throw new Error('JWT no permitido.');
    }
    if (
      typeof raw.sub !== 'string' ||
      !/^[1-9]\d*$/.test(raw.sub) ||
      !Number.isInteger(raw.rol) ||
      !Object.values(ROLES_SISTEMA).some((r) => r.id_rol === raw.rol) ||
      !Number.isInteger(raw.iat) ||
      !Number.isInteger(raw.exp) ||
      raw.iat! > ahora + TOLERANCIA_RELOJ_SEGUNDOS ||
      raw.exp! <= ahora ||
      raw.exp! <= raw.iat! ||
      raw.exp! - raw.iat! > JWT_TTL_SEGUNDOS
    ) {
      throw new Error('Claims JWT inválidos o expirados.');
    }

    return raw as JwtClaims;
  }

  private decodificarSegmento(segmento: string): unknown {
    const normalizado = segmento.replace(/-/g, '+').replace(/_/g, '/');
    const relleno = '='.repeat((4 - (normalizado.length % 4)) % 4);
    const bytes = Uint8Array.from(atob(normalizado + relleno), (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  }
}
