import { supabase } from '../lib/supabase';

export const adminService = {

  async listarColegios() {
    const { data, error } = await supabase
      .from('colegio')
      .select('*')
      .order('nombre', { ascending: true });

    if (error) throw new Error(`Error al listar colegios: ${error.message}`);
    return data;
  },

  async crearColegio({ nombre, direccion, telefono, correo }) {
    const { data, error } = await supabase
      .from('colegio')
      .insert({
        nombre,
        direccion: direccion || null,
        telefono: telefono || null,
        correo: correo || null,
        estado: 'activo',
      })
      .select()
      .single();

    if (error) throw new Error(`Error al crear colegio: ${error.message}`);
    return data;
  },

  async actualizarColegio(id_colegio, cambios) {
    const { data, error } = await supabase
      .from('colegio')
      .update(cambios)
      .eq('id_colegio', id_colegio)
      .select()
      .single();

    if (error) throw new Error(`Error al actualizar colegio: ${error.message}`);
    return data;
  },

  async listarUsuarios() {
    const { data, error } = await supabase
      .from('perfiles')
      .select(`
        *,
        colegio:id_colegio (
          id_colegio,
          nombre
        )
      `)
      .order('fecha_registro', { ascending: false });

    if (error) throw new Error(`Error al listar usuarios: ${error.message}`);
    return data;
  },

  async crearUsuario({ correo, password, nombre, apellido, rol, id_colegio, puede_crear_contenido }) {
    const { data, error } = await supabase.functions.invoke('gestionar-usuarios', {
      body: {
        accion: 'crear_usuario',
        correo,
        password,
        nombre,
        apellido,
        rol,
        id_colegio: id_colegio || null,
        puede_crear_contenido: Boolean(puede_crear_contenido),
      },
    });

    if (error) throw new Error(`Error de red/función al crear usuario: ${error.message}`);
    if (data?.error) throw new Error(data.error);

    return data.perfil;
  },

  async restablecerPassword(user_id, nueva_password) {
    const { data, error } = await supabase.functions.invoke('gestionar-usuarios', {
      body: {
        accion: 'reset_password',
        user_id,
        nueva_password,
      },
    });

    if (error) throw new Error(`Error de red/función al restablecer clave: ${error.message}`);
    if (data?.error) throw new Error(data.error);

    return data;
  },

  async cambiarEstadoUsuario(user_id, activo) {
    const { data, error } = await supabase.functions.invoke('gestionar-usuarios', {
      body: {
        accion: 'cambiar_estado',
        user_id,
        activo,
      },
    });

    if (error) throw new Error(`Error de red/función al cambiar estado: ${error.message}`);
    if (data?.error) throw new Error(data.error);

    return data;
  },

  async cambiarPermisoCrearContenido(user_id, puede_crear_contenido) {
    const { data, error } = await supabase
      .from('perfiles')
      .update({ puede_crear_contenido })
      .eq('id', user_id)
      .select()
      .single();

    if (error) throw new Error(`Error al actualizar permiso de usuario: ${error.message}`);
    return data;
  },

  async cambiarPermisoPorColegio(id_colegio, puede_crear_contenido) {
    const { data, error } = await supabase
      .from('perfiles')
      .update({ puede_crear_contenido })
      .eq('id_colegio', id_colegio)
      .select();

    if (error) throw new Error(`Error al actualizar permiso del colegio: ${error.message}`);
    return data;
  },

  async obtenerTiemposPorColegio() {
    const { data: colegios, error: errCol } = await supabase
      .from('colegio')
      .select('id_colegio, nombre, estado');

    if (errCol) throw new Error(`Error al cargar colegios: ${errCol.message}`);

    const { data: registros, error: errReg } = await supabase
      .from('registro_pausa')
      .select(`
        id_registro,
        duracion_segundos,
        terminada,
        fecha_inicio,
        perfiles:id_usuario (
          id_colegio
        )
      `);

    if (errReg) throw new Error(`Error al cargar registros de pausa: ${errReg.message}`);

    const mapaTiempos = new Map();

    colegios.forEach((col) => {
      mapaTiempos.set(col.id_colegio, {
        id_colegio: col.id_colegio,
        nombre: col.nombre,
        estado: col.estado,
        total_pausas: 0,
        pausas_completadas: 0,
        total_segundos: 0,
        total_minutos: 0,
      });
    });

    registros.forEach((reg) => {
      const idCol = reg.perfiles?.id_colegio;
      if (idCol && mapaTiempos.has(idCol)) {
        const item = mapaTiempos.get(idCol);
        item.total_pausas += 1;
        if (reg.terminada) item.pausas_completadas += 1;
        item.total_segundos += reg.duracion_segundos || 0;
        item.total_minutos = Math.round(item.total_segundos / 60);
      }
    });

    return Array.from(mapaTiempos.values()).sort((a, b) => b.total_segundos - a.total_segundos);
  },
};