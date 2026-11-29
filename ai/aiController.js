const OpenAI = require('openai');
const fs = require('fs');
const path = require('path');

const MAX_PROMPT_CHARS = 6000;
const MAX_ERRORS_CHARS = 8000;
const MAX_FILE_BYTES = 45000;
const EDITABLE_EXTENSIONS = new Set(['.js', '.cjs', '.mjs', '.json', '.html', '.css', '.ts']);
const DEFAULT_NVIDIA_MODEL = 'moonshotai/kimi-k3.1-pro';

/**
 * Devuelve la credencial de NVIDIA NIM configurada en Secrets.
 * Nunca se envía al navegador.
 */
function getNvidiaApiKey() {
    return String(process.env.NVIDIA_API_KEY || '').trim();
}

async function createNvidiaCompletion(payload = {}, requestOptions = {}) {
    const apiKey = getNvidiaApiKey();
    if (!apiKey) {
        throw new Error('NVIDIA_API_KEY no está configurada en Secrets.');
    }

    const client = new OpenAI({
        apiKey,
        baseURL: 'https://integrate.api.nvidia.com/v1',
        timeout: requestOptions.timeout ?? 45_000,
        maxRetries: requestOptions.maxRetries ?? 2
    });

    return client.chat.completions.create({
        model: process.env.NVIDIA_MODEL || DEFAULT_NVIDIA_MODEL,
        stream: false,
        ...payload
    }, requestOptions.signal ? { signal: requestOptions.signal } : undefined);
}

function resolveEditablePath(relativeFilePath) {
    if (typeof relativeFilePath !== 'string' || !relativeFilePath.trim()) return null;

    let projectRoot;
    try {
        projectRoot = fs.realpathSync(process.cwd());
    } catch {
        return null;
    }

    const isInsideProject = candidate => {
        const relative = path.relative(projectRoot, candidate);
        return relative !== '' &&
            relative !== '..' &&
            !relative.startsWith(`..${path.sep}`) &&
            !path.isAbsolute(relative);
    };

    const candidatePath = path.resolve(projectRoot, relativeFilePath);
    if (!isInsideProject(candidatePath) || !EDITABLE_EXTENSIONS.has(path.extname(candidatePath).toLowerCase())) {
        return null;
    }

    try {
        const realPath = fs.realpathSync(candidatePath);
        return isInsideProject(realPath) && EDITABLE_EXTENSIONS.has(path.extname(realPath).toLowerCase())
            ? realPath
            : null;
    } catch {
        return null;
    }
}

function extractCompleteCode(content) {
    if (typeof content !== 'string') return '';
    const codeBlock = content.match(/```(?:javascript|js|typescript|ts|json|html|css)?\s*\n?([\s\S]*?)```/i);
    return (codeBlock ? codeBlock[1] : content).trim();
}

function isSafeReplacement(originalCode, newCode) {
    if (!newCode || newCode.length < 80) return false;
    // Evita que una respuesta parcial de la IA sobrescriba un archivo completo.
    return newCode.length >= Math.min(800, Math.floor(originalCode.length * 0.35));
}

async function aiFixController(req, res) {
    const ownerId = process.env.OWNER_ID;
    if (!ownerId || req.session?.user?.id !== ownerId) {
        return res.status(403).json({ error: 'Solo el propietario puede aplicar reparaciones automáticas.' });
    }

    const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
    const relativeFilePath = req.body?.relativeFilePath;
    const currentErrors = typeof req.body?.currentErrors === 'string'
        ? req.body.currentErrors.trim().slice(0, MAX_ERRORS_CHARS)
        : '';

    if (!prompt) {
        return res.status(400).json({ error: 'Debes indicar qué quieres corregir.' });
    }
    if (prompt.length > MAX_PROMPT_CHARS) {
        return res.status(400).json({ error: 'La instrucción es demasiado larga.' });
    }

    const fullPath = resolveEditablePath(relativeFilePath);
    if (!fullPath || !fs.existsSync(fullPath) || !fs.statSync(fullPath).isFile()) {
        return res.status(404).json({ error: 'Archivo no encontrado o no permitido.' });
    }

    const codeContext = fs.readFileSync(fullPath, 'utf8');
    if (Buffer.byteLength(codeContext, 'utf8') > MAX_FILE_BYTES) {
        return res.status(413).json({
            error: 'El archivo es demasiado grande para una reparación automática segura. Divide la función en módulos más pequeños.'
        });
    }

    const backupPath = `${fullPath}.bak`;
    const systemInstruction = `Eres el programador experto de LegadoMC Network.

Devuelve el archivo COMPLETO ya corregido, y solo dentro de un bloque de código Markdown. No expliques nada fuera del bloque.
Conserva las funciones no relacionadas con la corrección solicitada.
Usa process.env.DISCORD_TOKEN para el token de Discord.
Estética: embeds en #FFD700 y #000000.
Puedes usar emojis profesionales según el contexto técnico.
La persistencia debe usar archivos JSON dentro de /data/.`;

    try {
        const completion = await createNvidiaCompletion({
            messages: [
                { role: 'system', content: systemInstruction },
                {
                    role: 'user',
                    content: `Archivo: ${relativeFilePath}\n\nCódigo actual:\n${codeContext}\n\nErrores: ${currentErrors || 'Ninguno'}\n\nInstrucción: ${prompt}`
                }
            ],
            max_tokens: 8192
        });

        const rawContent = completion.choices?.[0]?.message?.content;
        const newCode = extractCompleteCode(rawContent);

        if (!isSafeReplacement(codeContext, newCode)) {
            return res.status(422).json({
                error: 'La IA devolvió código incompleto. No se aplicó ningún cambio y tu archivo sigue intacto.'
            });
        }

        fs.copyFileSync(fullPath, backupPath);
        fs.writeFileSync(fullPath, newCode, 'utf8');

        // El entorno vuelve a levantar el proceso después de recibir la respuesta.
        setTimeout(() => process.kill(process.pid, 'SIGTERM'), 500);
        return res.json({
            success: true,
            message: 'Cambios aplicados. Se creó una copia .bak y el bot se reiniciará.'
        });
    } catch (error) {
        console.error('[AI-FIX] Error:', error?.status || '', error?.message || error);
        if (fs.existsSync(backupPath)) {
            try {
                fs.copyFileSync(backupPath, fullPath);
            } catch (rollbackError) {
                console.error('[AI-FIX] No se pudo restaurar la copia:', rollbackError?.message || rollbackError);
            }
        }
        return res.status(500).json({
            error: 'La reparación no se pudo completar. Tu respaldo se conservó.'
        });
    }
}

module.exports = {
    aiFixController,
    getNvidiaApiKey,
    createNvidiaCompletion
};