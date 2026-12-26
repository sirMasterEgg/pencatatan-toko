<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Akun saya: setiap pengguna bisa mengganti kata sandinya sendiri.
 */
class AccountController extends Controller
{
    public function show(Request $request): Response
    {
        /** @var User $user */
        $user = $request->user();

        return Inertia::render('account', [
            'account' => [
                'name' => $user->name,
                'login' => $user->username ?? $user->email,
                'group' => $user->group?->name,
            ],
        ]);
    }

    public function updatePassword(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'current_password' => ['required', 'current_password'],
            'password' => ['required', 'string', Password::min(8), 'confirmed'],
        ], [
            'current_password.current_password' => 'Kata sandi sekarang salah.',
            'password.confirmed' => 'Ulangi kata sandi baru dengan sama persis.',
        ], ['current_password' => 'kata sandi sekarang', 'password' => 'kata sandi baru']);

        /** @var User $user */
        $user = $request->user();
        $user->update(['password' => $data['password']]);

        return redirect()->route('account')->with('success', 'Kata sandi berhasil diganti.');
    }
}
