-- ============================================================================
-- FLUXOFAST: SISTEMA DE AUTENTICAÇÃO POR SENHA COM PRIMEIRO ACESSO
-- ============================================================================

-- 1. ADICIONAR COLUNAS EM auth.users CASO NÃO EXISTAM
ALTER TABLE auth.users ADD COLUMN IF NOT EXISTS password_hash TEXT;
ALTER TABLE auth.users ADD COLUMN IF NOT EXISTS first_access_completed BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE auth.users ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMPTZ;

-- 2. FUNÇÃO: VERIFICA STATUS DO USUÁRIO (WHITELIST, SENHA E PRIMEIRO ACESSO)
CREATE OR REPLACE FUNCTION public.check_user_auth_status(p_email TEXT)
RETURNS jsonb AS $$
DECLARE
    v_allowed public.allowed_users%ROWTYPE;
    v_user auth.users%ROWTYPE;
    v_profile public.profiles%ROWTYPE;
BEGIN
    -- Verifica Whitelist cadastrada pelo administrador
    SELECT * INTO v_allowed
    FROM public.allowed_users
    WHERE LOWER(email) = LOWER(TRIM(p_email));

    IF v_allowed.id IS NULL THEN
        RETURN jsonb_build_object(
            'allowed', false,
            'message', 'Acesso não autorizado: O e-mail informado não está cadastrado na Whitelist pelo administrador.'
        );
    END IF;

    -- Verifica usuário no schema de auth
    SELECT * INTO v_user
    FROM auth.users
    WHERE LOWER(email) = LOWER(TRIM(p_email));

    -- Verifica perfil público
    SELECT * INTO v_profile
    FROM public.profiles
    WHERE LOWER(email) = LOWER(TRIM(p_email));

    -- Se não tem senha ou não concluiu primeiro acesso
    IF v_user.id IS NULL OR v_user.password_hash IS NULL OR NOT v_user.first_access_completed THEN
        RETURN jsonb_build_object(
            'allowed', true,
            'has_password', false,
            'first_access', true,
            'email', v_allowed.email,
            'full_name', v_allowed.full_name,
            'role', v_allowed.role,
            'tenant_id', v_allowed.tenant_id
        );
    ELSE
        RETURN jsonb_build_object(
            'allowed', true,
            'has_password', true,
            'first_access', false,
            'email', v_allowed.email,
            'full_name', COALESCE(v_profile.full_name, v_allowed.full_name),
            'role', COALESCE(v_profile.role, v_allowed.role),
            'tenant_id', COALESCE(v_profile.tenant_id, v_allowed.tenant_id)
        );
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. FUNÇÃO: CADASTRAR SENHA NO PRIMEIRO ACESSO
CREATE OR REPLACE FUNCTION public.set_first_access_password(p_email TEXT, p_password TEXT)
RETURNS jsonb AS $$
DECLARE
    v_allowed public.allowed_users%ROWTYPE;
    v_user auth.users%ROWTYPE;
    v_profile public.profiles%ROWTYPE;
    v_hashed_password text;
    v_user_id uuid;
BEGIN
    -- 1. Verifica Whitelist
    SELECT * INTO v_allowed
    FROM public.allowed_users
    WHERE LOWER(email) = LOWER(TRIM(p_email));

    IF v_allowed.id IS NULL THEN
        RAISE EXCEPTION 'Acesso não autorizado: E-mail não consta na Whitelist.';
    END IF;

    -- 2. Validação da complexidade da senha (mínimo 6 caracteres)
    IF length(p_password) < 6 THEN
        RAISE EXCEPTION 'A senha deve conter no mínimo 6 caracteres.';
    END IF;

    v_hashed_password := crypt(p_password, gen_salt('bf', 8));

    -- 3. Verifica se usuário já existe em auth.users
    SELECT * INTO v_user
    FROM auth.users
    WHERE LOWER(email) = LOWER(TRIM(p_email));

    IF v_user.id IS NOT NULL THEN
        UPDATE auth.users
        SET 
            password_hash = v_hashed_password,
            first_access_completed = true,
            last_login_at = NOW()
        WHERE id = v_user.id
        RETURNING id INTO v_user_id;
    ELSE
        INSERT INTO auth.users (id, email, password_hash, first_access_completed, last_login_at)
        VALUES (v_allowed.id, v_allowed.email, v_hashed_password, true, NOW())
        RETURNING id INTO v_user_id;
    END IF;

    -- 4. Garante que o profile existe e está sincronizado
    SELECT * INTO v_profile
    FROM public.profiles
    WHERE id = v_user_id;

    RETURN jsonb_build_object(
        'success', true,
        'user', jsonb_build_object(
            'id', v_user_id,
            'email', v_allowed.email,
            'full_name', COALESCE(v_profile.full_name, v_allowed.full_name),
            'role', COALESCE(v_profile.role, v_allowed.role),
            'tenant_id', COALESCE(v_profile.tenant_id, v_allowed.tenant_id)
        )
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 4. FUNÇÃO: AUTENTICAR USUÁRIO COM E-MAIL E SENHA
CREATE OR REPLACE FUNCTION public.authenticate_user(p_email TEXT, p_password TEXT)
RETURNS jsonb AS $$
DECLARE
    v_allowed public.allowed_users%ROWTYPE;
    v_user auth.users%ROWTYPE;
    v_profile public.profiles%ROWTYPE;
BEGIN
    -- 1. Verifica Whitelist
    SELECT * INTO v_allowed
    FROM public.allowed_users
    WHERE LOWER(email) = LOWER(TRIM(p_email));

    IF v_allowed.id IS NULL THEN
        RAISE EXCEPTION 'Acesso não autorizado: E-mail não cadastrado na Whitelist.';
    END IF;

    -- 2. Verifica registro em auth.users
    SELECT * INTO v_user
    FROM auth.users
    WHERE LOWER(email) = LOWER(TRIM(p_email));

    IF v_user.id IS NULL OR v_user.password_hash IS NULL OR NOT v_user.first_access_completed THEN
        RAISE EXCEPTION 'Primeiro acesso detectado. Por favor, cadastre sua senha inicial.';
    END IF;

    -- 3. Valida Hash da Senha
    IF crypt(p_password, v_user.password_hash) != v_user.password_hash THEN
        RAISE EXCEPTION 'Senha incorreta. Verifique suas credenciais.';
    END IF;

    -- Atualiza timestamp de login
    UPDATE auth.users SET last_login_at = NOW() WHERE id = v_user.id;

    -- Obtém o perfil
    SELECT * INTO v_profile FROM public.profiles WHERE id = v_user.id;

    RETURN jsonb_build_object(
        'success', true,
        'user', jsonb_build_object(
            'id', v_user.id,
            'email', v_allowed.email,
            'full_name', COALESCE(v_profile.full_name, v_allowed.full_name),
            'role', COALESCE(v_profile.role, v_allowed.role),
            'tenant_id', COALESCE(v_profile.tenant_id, v_allowed.tenant_id)
        )
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
