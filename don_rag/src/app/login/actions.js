"use server";
import { AuthError } from "next-auth";
import { signIn } from "@/auth";
export async function loginAction(_prev, fd) {
    try {
        await signIn("credentials", {
            username: String(fd.get("username") ?? ""),
            password: String(fd.get("password") ?? ""),
            redirectTo: "/",
        });
    }
    catch (e) {
        if (e instanceof AuthError)
            return { error: "Wrong username or password, or the account is locked for a few minutes." };
        throw e; // the redirect after a successful login is thrown by Auth.js
    }
    return {};
}
