package eamu.ceed.yaepe

object E {
    fun a(arg4: CharSequence): ByteArray {
        if (arg4.length % 2 != 0) {
            throw IllegalArgumentException("Trailing nibble detected")
        }

        val v1 = ByteArray(arg4.length / 2)
        var v0: Int
        v0 = 0
        while (v0 < v1.size) {
            v1[v0] = (E.a(arg4[v0 * 2]).toInt() shl 4 or E.a(arg4[v0 * 2 + 1]).toInt()).toByte()
            ++v0
        }

        return v1
    }

    fun a(arg5: ByteArray): String {
        val v1 = "0123456789ABCDEF"
        val v2 = CharArray(arg5.size shl 1)
        var v0: Int
        v0 = 0
        while (v0 < arg5.size) {
            v2[v0 * 2] = v1[(arg5[v0].toInt() and 255).ushr(4)]
            v2[v0 * 2 + 1] = v1[arg5[v0].toInt() and 15]
            ++v0
        }

        return String(v2)
    }

    private fun a(arg3: Char): Byte {
        return when (arg3.toInt()) {
            in 48..57 -> (arg3.toInt() - 48).toByte()
            in 65..70 -> (arg3.toInt() - 55).toByte()
            in 97..102 -> (arg3.toInt() - 87).toByte()
            // Silently mapping unknown characters to zero would turn a bad
            // input into a wrong result; fail loudly instead.
            else -> throw IllegalArgumentException("Invalid hexadecimal character: $arg3")
        }
    }
}

