"use client";

import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button, Input, Card, CardHeader, CardContent } from "@/components/ui";

export default function RegisterPage() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");

    // Validation State
    const [emailError, setEmailError] = useState("");
    const [passwordError, setPasswordError] = useState("");
    const [isPasswordFocused, setIsPasswordFocused] = useState(false);

    const { registerWithEmail } = useAuth();
    const router = useRouter();

    const validateEmail = (email: string) => {
        const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!regex.test(email)) {
            setEmailError("Please enter a valid email address.");
            return false;
        }
        setEmailError("");
        return true;
    };

    const checkPasswordStrength = (pass: string) => {
        if (pass.length < 8) {
            setPasswordError("Password must be at least 8 characters.");
            return false;
        }
        // Optional: Add more checks (numbers, special chars)
        // const hasNumber = /\d/.test(pass);
        // if (!hasNumber) ...
        setPasswordError("");
        return true;
    };

    const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = e.target.value;
        setEmail(val);
        if (val) validateEmail(val);
    };

    const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = e.target.value;
        setPassword(val);
        if (val) checkPasswordStrength(val);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");

        const isEmailValid = validateEmail(email);
        const isPasswordValid = checkPasswordStrength(password);

        if (!isEmailValid || !isPasswordValid) {
            return;
        }

        try {
            await registerWithEmail(email, password);
            router.push("/dashboard");
        } catch (err: any) {
            setError(err.message || "Failed to register");
        }
    };

    return (
        <Card>
            <CardHeader>
                <h2 className="text-center text-2xl font-bold text-gray-900">Create Account</h2>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleSubmit} className="space-y-6">
                    {error && <p className="text-red-500 text-sm text-center">{error}</p>}
                    <div>
                        <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                            Email address
                        </label>
                        <div className="mt-1">
                            <Input
                                id="email"
                                type="email"
                                required
                                value={email}
                                onChange={handleEmailChange}
                                placeholder="you@example.com"
                                className={emailError ? "border-red-500 focus:border-red-500 focus:ring-red-500" : ""}
                            />
                            {emailError && <p className="mt-1 text-xs text-red-500">{emailError}</p>}
                        </div>
                    </div>

                    <div>
                        <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                            Password
                        </label>
                        <div className="mt-1">
                            <Input
                                id="password"
                                type="password"
                                required
                                value={password}
                                onChange={handlePasswordChange}
                                onFocus={() => setIsPasswordFocused(true)}
                                onBlur={() => setIsPasswordFocused(false)}
                                placeholder="********"
                                className={passwordError ? "border-red-500" : ""}
                            />
                            {/* Password hints */}
                            {(passwordError || isPasswordFocused) && (
                                <p className={`mt-1 text-xs ${passwordError ? "text-red-500" : "text-gray-500"}`}>
                                    {passwordError || "Must be at least 8 characters."}
                                </p>
                            )}
                        </div>
                    </div>

                    <Button type="submit" className="w-full btn-primary">
                        Sign up
                    </Button>

                    <div className="text-center text-sm">
                        <span className="text-gray-500">Already have an account? </span>
                        <Link href="/login" className="font-medium text-coral hover:text-coral-dark">
                            Sign in
                        </Link>
                    </div>
                </form>
            </CardContent>
        </Card>
    );
}
