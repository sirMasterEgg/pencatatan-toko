<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class LoginController extends Controller
{
    public function create(): Response
    {
        return Inertia::render('auth/login');
    }

    public function store(Request $request): RedirectResponse
    {
        $credentials = $request->validate([
            'login' => ['required', 'string', 'max:255'],
            'password' => ['required', 'string'],
        ], [], ['login' => 'username atau email']);

        // Username tidak boleh memuat "@", jadi isian dengan "@" pasti email.
        $login = trim($credentials['login']);
        $by = str_contains($login, '@') ? ['email' => $login] : ['username' => mb_strtolower($login)];

        if (! Auth::attempt([...$by, 'password' => $credentials['password']], $request->boolean('remember'))) {
            throw ValidationException::withMessages(['login' => __('auth.failed')]);
        }

        if ($request->user()?->isDisabled()) {
            Auth::logout();

            throw ValidationException::withMessages(['login' => __('auth.disabled')]);
        }

        $request->session()->regenerate();

        return redirect()->intended(route('dashboard'));
    }

    public function destroy(Request $request): RedirectResponse
    {
        Auth::logout();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()->route('login');
    }
}
