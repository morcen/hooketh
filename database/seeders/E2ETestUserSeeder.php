<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class E2ETestUserSeeder extends Seeder
{
    /**
     * Seed the fixed, already-verified user that tests/e2e/specs/global-setup.ts
     * logs in as. Seeding it up front lets that setup's "log in first" path
     * succeed directly instead of falling through to the registration flow,
     * which would get stuck behind the app's email verification gate with no
     * way for the e2e suite to click the verification link.
     */
    public function run(): void
    {
        User::factory()->withPersonalTeam()->create([
            'name' => 'E2E Tester',
            'email' => 'e2e@hooketh.test',
            'password' => Hash::make('Password1!'),
            'email_verified_at' => now(),
        ]);
    }
}
