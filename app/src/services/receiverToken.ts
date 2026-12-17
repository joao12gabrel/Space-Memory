// v389 token do recetor — explicação simples (Joao, 2026-12-17):
// o token é UM SÓ, o mesmo para todos os pedidos de imagem e vídeo.
// Não é um token por pedido. Ele serve como chave da caixa do servidor:
// prova que o clipe/imagem que chega é teu. Antes cada notebook pedia
// colar outra vez; agora cola-se UMA vez por sessão do Kaggle/Colab e
// todos os pedidos dessa sessão reutilizam. Melhor ainda: guardar uma
// vez nos Kaggle Secrets (ou Colab Secrets) com o nome
// RENDER_TOKEN e nunca mais colar.
export const receiverTokenVersion = 'token-uma-vez-v389-render-token-v414';
export const TOKEN_SIMPLE =
  '🔑 O token é um só — o mesmo para todos os pedidos (imagem e vídeo). ' +
  'Não precisas de um token novo por pedido. Colas uma vez por sessão ' +
  'do Kaggle/Colab e serve para todos os pedidos dessa sessão. ' +
  'Ou guarda-o uma vez nos Secrets e nunca mais colas.';
export const KAGGLE_SECRETS_STEPS = [
  'Kaggle (uma vez só): abre o notebook → Add-ons → Secrets → Add a new secret.',
  'Label: RENDER_TOKEN · Value: cola o mesmo token do Render/app → Save.',
  'Liga o interruptor desse secret para este notebook (fica ligado nos teus notebooks).',
  'Pronto: os notebooks encontram o token sozinhos — nunca mais colas, em nenhum pedido.',
  'Colab: 🔑 Secrets (barra esquerda) → Add new secret, nome RENDER_TOKEN, mesmo valor, liga o acesso ao notebook.',
] as const;
/** Linhas Python partilhadas (imagem+vídeo): obter_token_recetor()
 *  procura Kaggle Secrets → Colab Secrets → ambiente → getpass UMA vez
 *  e guarda em memória da sessão (_SM_TOKEN). O valor nunca vai dentro
 *  do notebook nem é impresso. */
export function receiverTokenPythonLines(): string[] {
  return [
    '# 🔑 Token do recetor: UM SÓ para todos os pedidos (imagem e vídeo).',
    '# Procura nos Kaggle/Colab Secrets (RENDER_TOKEN); se não houver,',
    '# pede colar UMA vez nesta sessão e reutiliza para todos os pedidos.',
    'import getpass, os',
    'def obter_token_recetor():',
    '    if globals().get("_SM_TOKEN"):',
    '        return globals()["_SM_TOKEN"]',
    '    token = ""',
    '    try:  # Kaggle Secrets (guardado uma vez, nunca mais colar)',
    '        from kaggle_secrets import UserSecretsClient',
    '        token = UserSecretsClient().get_secret("RENDER_TOKEN") or UserSecretsClient().get_secret("SPACE_MEMORY_TOKEN") or ""',
    '    except Exception:',
    '        pass',
    '    if not token:',
    '        try:  # Colab Secrets',
    '            from google.colab import userdata',
    '            token = userdata.get("RENDER_TOKEN") or userdata.get("SPACE_MEMORY_TOKEN") or ""',
    '        except Exception:',
    '            pass',
    '    token = (token or (os.environ.get("RENDER_TOKEN", "") or os.environ.get("SPACE_MEMORY_TOKEN", ""))).strip()',
    '    if not token:',
    '        token = getpass.getpass("Token do recetor (o MESMO para todos os pedidos; cola uma vez nesta sessão): ").strip()',
    '    globals()["_SM_TOKEN"] = token',
    '    return token',
  ];
}
export const receiverTokenCell = (): string =>
  [...receiverTokenPythonLines(),
   'print("🔑 Token pronto (escondido) — serve para TODOS os pedidos desta sessão, não volta a pedir.")',
   '_ = obter_token_recetor()'].join('\n');
export function validateReceiverToken(): boolean {
  const py = receiverTokenPythonLines().join('\n');
  return receiverTokenVersion.includes('render-token-v414')
    && TOKEN_SIMPLE.includes('um só') && KAGGLE_SECRETS_STEPS.length === 5
    && py.includes('UserSecretsClient') && py.includes('get_secret("RENDER_TOKEN")') && py.includes('get_secret("SPACE_MEMORY_TOKEN")')
    && py.includes('google.colab') && py.includes('_SM_TOKEN')
    && (py.match(/getpass\.getpass/g) || []).length === 1
    && !/smp_[a-z0-9]/i.test(py);
}
