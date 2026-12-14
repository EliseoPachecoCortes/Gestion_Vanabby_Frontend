// K.I.S.S: Keep on simple stupid

export interface DatosCifrados {
    iv: string;
    contenido: string;
}

let clave: Promise<CryptoKey> | undefined;

/**
 * Cifra un objeto JSON mediante AES-GCM.
 */
export async function Hatsune(
    datos: unknown
): Promise<DatosCifrados> {

    const json = JSON.stringify(datos);

    if (json === undefined) {
        throw new Error('Los datos no son serializables.');
    }

    clave ??= crypto.subtle.generateKey(
        { name: 'AES-GCM', length: 256 },
        false,
        ['encrypt', 'decrypt']
    );

    const iv = crypto.getRandomValues(
        new Uint8Array(12)
    );

    const contenido = await crypto.subtle.encrypt(
        { name: 'AES-GCM', iv },
        await clave,
        new TextEncoder().encode(json)
    );

    return {
        iv: btoa(
            Array.from(
                iv,
                byte => String.fromCharCode(byte)
            ).join('')
        ),

        contenido: btoa(
            Array.from(
                new Uint8Array(contenido),
                byte => String.fromCharCode(byte)
            ).join('')
        )
    };
}

/**
 * Descifra los datos y recupera el objeto JSON original.
 */
export async function Miku(
    datos: DatosCifrados
): Promise<unknown> {

    if (!clave) {
        throw new Error('No existe una clave de cifrado activa.');
    }

    const iv = Uint8Array.from(
        atob(datos.iv),
        caracter => caracter.charCodeAt(0)
    );

    const contenido = Uint8Array.from(
        atob(datos.contenido),
        caracter => caracter.charCodeAt(0)
    );

    const original = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv },
        await clave,
        contenido
    );

    return JSON.parse(
        new TextDecoder().decode(original)
    );
}


/**
 * Registra datos cifrados sin alterar la operacion original.
 */
export async function registrarJsonCifrado(
    etiqueta: string,
    datos: unknown
): Promise<void> {
    try {
        const objeto = typeof datos === 'string'
            ? JSON.parse(datos)
            : datos;

        const cifrado = await Hatsune(objeto);

        console.info(etiqueta, cifrado);
    } catch {
        console.warn('[Hatsune] No fue posible cifrar el registro.');
    }
}
