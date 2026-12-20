export const ringCryptoRuntime = `
fn ring_hmac(algorithm: jayess_ring::hmac::Algorithm, key: &[u8], bytes: &[u8]) -> Vec<u8> {
    use jayess_ring::hmac;
    let key = hmac::Key::new(algorithm, key);
    hmac::sign(&key, bytes).as_ref().to_vec()
}

fn ring_hkdf(key: &[u8], salt: &[u8], info: &[u8], size: f64) -> Result<Vec<u8>, &'static str> {
    use jayess_ring::hkdf;
    struct OutputSize(usize);
    impl hkdf::KeyType for OutputSize { fn len(&self) -> usize { self.0 } }
    if !(0.0..=8160.0).contains(&size) || size.fract() != 0.0 {
        return Err("expected a whole output length from 0 to 8160");
    }
    let salt = hkdf::Salt::new(hkdf::HKDF_SHA256, if salt.is_empty() { &[0; 32] } else { salt });
    let prk = salt.extract(key);
    let info = [info];
    let mut output = vec![0; size as usize];
    let okm = prk.expand(&info, OutputSize(output.len())).map_err(|_| "key derivation failed")?;
    okm.fill(&mut output).map_err(|_| "key derivation failed")?;
    Ok(output)
}

fn ring_random(count: f64) -> Result<Vec<u8>, &'static str> {
    use jayess_ring::rand::{SecureRandom, SystemRandom};
    if !(count >= 0.0 && count < isize::MAX as f64 && count.fract() == 0.0) {
        return Err("expected a non-negative whole byte count in range");
    }
    let mut output = Vec::new();
    output.try_reserve_exact(count as usize).map_err(|_| "could not allocate the requested buffer")?;
    output.resize(count as usize, 0);
    SystemRandom::new().fill(&mut output).map_err(|_| "system randomness unavailable")?;
    Ok(output)
}
`;
